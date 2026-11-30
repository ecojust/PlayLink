// Text the view shows for world things: hover labels and hints, pickup names, float text,
// hero name tags.
// Pure (no three.js / DOM) so node tests cover it.
import { NODES, BUILDINGS, MONSTERS, RESOURCES, CONSUMABLES, TOOLS, HEARTFIRE, RARITIES, HEROES, ALTAR_FOCI } from '../config/content.js';
import { altarOffer } from '../logic/trial.js';
import { rewardLine } from '../ui/format.js';
import { t } from '../i18n/index.js';

// True when the player owns `toolId` or a tool that upgrades it (gold_axe counts as axe).
export function hasTool(tools, toolId) {
  return Object.keys(TOOLS).some((id) => tools[id] && (id === toolId || TOOLS[id].upgrades === toolId));
}

const GATHER_VERB = { tree: t('砍伐'), rock: t('开采') }; // by what the node's tool gathers

// target: { kind: 'node'|'building'|'fire'|'pickup'|'monster'|'merchant'|'altar', entity }
// ctx: { tools, resources, day } from sim.uiState(). Returns { label, hint, color? }.
export function describeTarget({ kind, entity }, { tools, resources, day }) {
  switch (kind) {
    case 'node': {
      const def = NODES[entity.type];
      if (entity.type === 'chest') return { label: def.name, hint: t('左键 打开') };
      if (def.tool) {
        return hasTool(tools, def.tool)
          ? { label: def.name, hint: t('左键 {verb}', { verb: GATHER_VERB[TOOLS[def.tool].gathers] }) }
          : { label: def.name, hint: t('需要{tool}', { tool: TOOLS[def.tool].name }) };
      }
      return { label: def.name, hint: entity.type === 'berry_bush' ? t('左键 采摘') : t('左键 采集') };
    }
    case 'building': {
      const def = BUILDINGS[entity.type];
      const label = def.levels?.length > 1 ? t('{name} · {level} 级', { name: def.name, level: entity.level }) : def.name;
      return { label, hint: entity.hp < entity.maxHp ? t('左键 查看 · 按住 修理') : t('左键 查看') };
    }
    case 'fire':
      return { label: HEARTFIRE.name, hint: resources.wood > 0 ? t('按住左键 添柴') : t('需要木材添柴') };
    case 'pickup':
      return { ...pickupName(entity.what), hint: t('拾取') };
    case 'monster':
      return { label: entity.eliteName ?? MONSTERS[entity.type].name, hint: t('左键 攻击') };
    // ---- Merchant & gear ----
    case 'merchant':
      return { label: entity.name, hint: entity.state === 'leaving' ? t('收摊了') : t('左键 交易'), color: `#${MERCHANT_TAG[entity.type].toString(16)}` };
    // ---- Rift trial ----
    case 'altar': {
      const { tier, rewards } = altarOffer(entity, day);
      const focus = ALTAR_FOCI[entity.focus];
      const label = t('{focus} · 第 {tier} 阶', { focus: focus.name, tier });
      const done = entity.clearedDay === day;
      return { label, color: focus.color, hint: [done ? t('今日已完成') : t('左键 查看试炼'), t('奖励 {reward}', { reward: rewardLine(rewards) })].join(' · ') };
    }
    default:
      throw new Error(`describeTarget: unknown kind ${kind}`);
  }
}

// { label, color? } for a pickup's contents: { resource, n } | { consumable, n } | { item }.
export function pickupName(what) {
  if (what.item) return { label: what.item.name, color: RARITIES[what.item.rarity].color };
  const def = what.resource ? RESOURCES[what.resource] : CONSUMABLES[what.consumable];
  return { label: what.n > 1 ? `${def.name} ×${what.n}` : def.name };
}

// A hero's standing order in a word (sim.world heroes' order.kind).
export const ORDER_NAMES = { guard: t('守卫'), follow: t('跟随'), hold: t('驻守') };

// "晨曦圣骑 · 3 级 · 跟随": the name tag above a summoned hero.
export const heroTag = (hero) =>
  t('{name} · {level} 级 · {order}', { name: HEROES[hero.type].name, level: hero.level, order: ORDER_NAMES[hero.order.kind] });

// ---- Merchant & gear ----
// The merchant's colour on his name tag and hover label: warm for 行商, shard violet for 黑市行商.
export const MERCHANT_TAG = { merchant: 0xffd79a, black_market: 0xc6a8ff };

// His name tag, which says so once he packs up.
export const merchantTag = (m) => (m.state === 'leaving' ? t('{name} · 收摊了', { name: m.name }) : m.name);
