// The heroes' orders from the chat (§5.5): { hero (type), action, at? (guard, hold), target? (focus) },
// checked by parseReply (prompt.js) or taken from QUICK_ORDERS. applyOrders hands each to the sim
// (orderHero, setHeroFocus, castHeroSkill) and returns a line per order for the chat log: what the hero
// does now, or why it cannot.
import { HEROES, MONSTERS } from '../config/content.js';
import { builtOf } from '../logic/buildings.js';
import { ORDER_NAMES } from '../game/labels.js';
import { COMPASS, compassPoint, templeFront } from './places.js';
import { t } from '../i18n/index.js';

export const ACTIONS = ['guard', 'follow', 'hold', 'focus', 'cast'];
const MOVES = new Set(['guard', 'follow', 'hold']); // a hero takes one of these at a time

// Where a guard or hold order goes, as the chat log names it: beside the player, the point the player
// marked on the ground, the fire, the temple, where the hero stands, or the camp's edge toward a
// compass direction.
export const PLACE_NAMES = {
  player: t('你身边'),
  mark: t('标记点'),
  fire: t('薪火旁'),
  temple: t('圣堂前'),
  here: t('原地'),
  ...Object.fromEntries(Object.entries(COMPASS).map(([id, { name }]) => [id, t('营地{dir}侧', { dir: name })])),
};
// A guard or hold order that names no place goes here.
export const DEFAULT_PLACE = { guard: 'fire', hold: 'here' };

// What a focus order can put first (sim.setHeroFocus), as the log names it; 'none' clears the focus.
export const TARGET_NAMES = {
  boss: t('首领'),
  elite: t('精英'),
  ...Object.fromEntries(Object.entries(MONSTERS).map(([id, def]) => [id, def.name])),
};

// The panel's buttons, which need no key.
export const QUICK_ORDERS = {
  follow: { label: t('跟随我'), order: { action: 'follow' } },
  guard: { label: t('守卫营地'), order: { action: 'guard', at: 'fire' } },
  hold: { label: t('原地驻守'), order: { action: 'hold', at: 'here' } },
  cast: { label: t('释放技能'), order: { action: 'cast' } },
};

const FIRE = { x: 0, z: 0 };

// The ground `at` names, or null for a temple that is not standing.
function placeOf(sim, hero, at, mark) {
  switch (at) {
    case 'player': return sim.world.player;
    case 'mark': return mark;
    case 'fire': return FIRE;
    case 'temple': {
      const temple = builtOf(sim, 'temple');
      return temple === null ? null : templeFront(temple);
    }
    // An unsummoned hero stands nowhere; orderHero then says it is not summoned.
    case 'here': return sim.world.heroes.get(hero) ?? FIRE;
    default: return compassPoint(sim, at);
  }
}

// → the sim's { ok, reason? } and, for success, what the hero does now.
function apply(sim, { hero, action, at, target }, mark) {
  switch (action) {
    case 'follow':
      return { ...sim.orderHero(hero, { kind: 'follow' }), label: t('跟随你') };
    case 'guard':
    case 'hold': {
      const place = placeOf(sim, hero, at, mark);
      if (place === null) return { ok: false, reason: t('营地里还没有圣堂') };
      return { ...sim.orderHero(hero, { kind: action, x: place.x, z: place.z }), label: t('在{place}{order}', { place: PLACE_NAMES[at], order: ORDER_NAMES[action] }) };
    }
    case 'focus':
      return target === 'none'
        ? { ...sim.setHeroFocus(hero, null), label: t('不再优先攻击') }
        : { ...sim.setHeroFocus(hero, target), label: t('优先攻击{target}', { target: TARGET_NAMES[target] }) };
    case 'cast':
      return { ...sim.castHeroSkill(hero), label: t('准备释放「{skill}」', { skill: HEROES[hero].skill.name }) };
    default:
      throw new Error(`orders: unknown action ${action}`);
  }
}

// mark: the point marked in the chat { x, z }. → [{ hero, ok, text }], one per order, in order.
export function applyOrders(sim, orders, mark) {
  return orders.map((order) => {
    const name = HEROES[order.hero].name;
    const { ok, reason, label } = apply(sim, order, mark);
    const said = (line) => t('{name}：{line}', { name, line });
    const text = ok ? said(label) : reason.startsWith(name) ? reason : said(reason);
    return { hero: order.hero, ok, text };
  });
}

// The slot an order fills: from one reply a hero takes one move (guard, follow or hold), one focus and
// one cast, the later order in a slot replacing the earlier.
export const orderSlot = (order) => `${order.hero} ${MOVES.has(order.action) ? 'move' : order.action}`;
