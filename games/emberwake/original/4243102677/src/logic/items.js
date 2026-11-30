// Equipment items: creation, naming and tooltips. An item is an immutable plain object:
//   { uid, base, slot, rarity, ilvl, name, stats, affixes: [{ id, value }], legendary?, setPiece?, enhance?,
//     tooltip: { lines } }
// `stats` holds the item's own numbers after item level, rarity and the forge's enhance (plus a
// legendary's or set piece's fixed bonuses); `affixes` hold rolled values already scaled by item level.
// setPiece (an id in SET_PIECES) and enhance (1 … FORGE.maxEnhance) are only there when set.
import { WEAPON_BASES, ARMOR_BASES, TRINKET_BASES, AFFIXES, LEGENDARY, LEGENDARIES, RARITIES, SET_PIECES, SMITHY_TIERS } from '../config/content.js';
import { LOOT, FORGE } from '../config/balance.js';
import { t } from '../i18n/index.js';

export const BASES = { ...WEAPON_BASES, ...ARMOR_BASES, ...TRINKET_BASES };
export const SLOTS = ['weapon', 'armor', 'trinket'];
export const SET_RARITY = 3; // set pieces are epic
// What a held or worn id (a base, a tool, 'torch' or 'none') looks and swings like: a high-tier or smithy
// base's `look`, else itself.
export const lookOf = (id) => BASES[id]?.look ?? id;

const round1 = (v) => Math.round(v * 10) / 10;
// Stats a trinket base may carry; its first one (in the base's own order) is its main stat.
const TRINKET_STATS = ['light', 'crit', 'moveSpeed', 'regen', 'fireSavePct', 'lifesteal', 'damagePct', 'critDamagePct'];

// ---- Merchant & gear ----
// The stat the forge's enhance raises: weapon damage, armor, or a trinket's first stat.
export function mainStat(base) {
  const b = BASES[base];
  if (b.slot === 'weapon') return 'damage';
  if (b.slot === 'armor') return 'armor';
  return Object.keys(b).find((key) => TRINKET_STATS.includes(key));
}

function enhanced(base, stats, enhance) {
  const key = mainStat(base);
  const v = stats[key] * (1 + (FORGE.enhancePct / 100) * enhance);
  stats[key] = key === 'armor' ? Math.round(v) : round1(v);
}

// The item's base numbers at its level and rarity.
function baseStats(base, rarity, ilvl) {
  const mult = RARITIES[rarity].mult;
  const lv = ilvl - 1;
  const b = BASES[base];
  const s = {};
  if (b.slot === 'weapon') {
    s.damage = round1(b.damage * (1 + LOOT.damagePerLevel * lv) * mult);
    s.attackRate = b.attackRate;
    s.range = b.range;
    if (b.aoe) s.aoe = b.aoe;
    if (b.stun) s.stun = b.stun;
    if (b.crit) s.crit = b.crit;
  } else if (b.slot === 'armor') {
    s.armor = Math.round(b.armor * (1 + LOOT.armorPerLevel * lv) * mult);
    if (b.maxHp) s.maxHp = Math.round(b.maxHp * mult);
    if (b.thorns) s.thorns = round1(b.thorns * mult);
    if (b.moveSpeed) s.moveSpeed = b.moveSpeed;
    if (b.frostbite) s.frostbite = b.frostbite;
  } else {
    for (const key of Object.keys(b)) if (TRINKET_STATS.includes(key)) s[key] = round1(b[key] * mult);
  }
  return s;
}

// `count` affixes for an item in `slot`, distinct from each other and from the ones it already `has`.
export function rollAffixes(rng, slot, count, ilvl, has = []) {
  const pool = Object.keys(AFFIXES).filter((id) => AFFIXES[id].slots.includes(slot) && !has.some((a) => a.id === id));
  const out = [];
  for (let k = 0; k < count; k++) {
    const id = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
    const { range, scales } = AFFIXES[id];
    let v = range[0] + (range[1] - range[0]) * rng.next();
    if (scales) v *= 1 + LOOT.affixPerLevel * (ilvl - 1);
    const whole = Number.isInteger(range[0]) && Number.isInteger(range[1]);
    out.push({ id, value: whole ? Math.round(v) : round1(v) });
  }
  return out;
}

function itemName(item) {
  const forged = item.enhance ? ` +${item.enhance}` : '';
  if (item.legendary) return LEGENDARIES[item.legendary].name + forged;
  if (item.setPiece) return SET_PIECES[item.setPiece].name + forged;
  const baseName = BASES[item.base].name;
  return (item.affixes.length ? t('{affix}之 {base}', { affix: AFFIXES[item.affixes[0].id].name, base: baseName }) : baseName) + forged;
}

// How many affixes an item of this base and rarity carries: its rarity's, plus a star-tier piece's extra.
export const affixCountOf = (base, rarity) =>
  RARITIES[rarity].affixes + (BASES[base].smithy === undefined ? 0 : SMITHY_TIERS[BASES[base].smithy - 1].extraAffixes ?? 0);

// Creates an item. `legendary` (an id in LEGENDARIES) forces its base and legendary rarity; `setPiece`
// (an id in SET_PIECES) its base and epic rarity. `affixes` given (the forge remaking an item) are kept
// and nothing is drawn from rng; otherwise they are rolled. `enhance` is the forge's level.
export function createItem(rng, { uid, base, rarity, ilvl, legendary = null, setPiece = null, affixes = null, enhance = 0 }) {
  if (legendary) {
    base = LEGENDARIES[legendary].base;
    rarity = LEGENDARY;
  }
  if (setPiece) {
    base = SET_PIECES[setPiece].base;
    rarity = SET_RARITY;
  }
  const slot = BASES[base].slot;
  const stats = baseStats(base, rarity, ilvl);
  if (enhance) enhanced(base, stats, enhance);
  const fixed = legendary ? LEGENDARIES[legendary].stats : setPiece ? SET_PIECES[setPiece].stats : {};
  for (const [k, v] of Object.entries(fixed)) stats[k] = round1((stats[k] ?? 0) + v);
  const item = { uid, base, slot, rarity, ilvl, name: '', stats, affixes: affixes ?? rollAffixes(rng, slot, affixCountOf(base, rarity), ilvl) };
  if (legendary) item.legendary = legendary;
  if (setPiece) item.setPiece = setPiece;
  if (enhance) item.enhance = enhance;
  item.name = itemName(item);
  item.tooltip = describeItem(item);
  return item;
}

const signed = (v) => (v > 0 ? `+${v}` : `${v}`);
const STAT_LINES = {
  damage: (v) => t('伤害 {v}', { v }),
  attackRate: (v) => t('攻击速度 {v} 次/秒', { v }),
  range: (v) => t('攻击距离 {v} 米', { v }),
  armor: (v) => t('护甲 {v}', { v }),
  maxHp: (v) => t('最大生命 +{v}', { v }),
  damagePct: (v) => t('伤害 +{v}%', { v }),
  multishot: (v) => t('一次射出 {v} 支箭', { v }),
  aoe: (v) => t('震击范围 {v} 米', { v }),
  stun: (v) => t('眩晕 {v} 秒', { v }),
  crit: (v) => t('暴击率 +{v}%', { v }),
  lifesteal: (v) => t('吸血 {v}%', { v }),
  thorns: (v) => t('反伤 {v}', { v }),
  moveSpeed: (v) => t('移动速度 {v}%', { v: signed(v) }),
  light: (v) => t('照明范围 +{v} 米', { v }),
  regen: (v) => t('每秒恢复 {v} 生命', { v }),
  fireSavePct: (v) => t('薪火燃烧速度 -{v}%', { v }),
  critDamagePct: (v) => t('暴击伤害 +{v}%', { v }),
  frostbite: (v) => t('近身攻击你的怪物减速 {v}%', { v }),
  attackSpeedPct: (v) => t('攻击速度 +{v}%', { v }),
};

// Tooltip body: the item's stat lines, weapon traits, affix lines, then a legendary's flavor text.
function describeItem(item) {
  const b = BASES[item.base];
  const lines = [];
  for (const [key, fmt] of Object.entries(STAT_LINES)) if (item.stats[key] !== undefined) lines.push(fmt(item.stats[key]));
  if (b.type === 'ranged') lines.push(t('远程：向鼠标方向射击'));
  if (b.cleave) lines.push(t('横扫前方所有敌人'));
  if (b.chopTier) lines.push(t('可以当作黄金斧伐木'));
  for (const a of item.affixes) lines.push(AFFIXES[a.id].format.replace('{v}', a.value));
  if (item.legendary) lines.push(t('「{desc}」', LEGENDARIES[item.legendary]));
  return { lines };
}
