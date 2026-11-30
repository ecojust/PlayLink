// The merchant's panel (行商 / 黑市行商), opened by clicking him or pressing M near him, in three tabs:
//   货物  his gear stock (left-click or 购买 buys a piece into the bag), the goods 秘典 / 生命之种 /
//         薪火之髓 at their climbing prices, consumables for gold, and a fresh stock for shards;
//   锻造  pick a worn or carried item, then enhance it a level or reforge its affixes;
//   洗点  respec the faction or the attribute points; a row with nothing to respec is dimmed.
// Every button stays clickable when short: the game answers with its reason.
import { CONSUMABLES, MERCHANT_NAMES, SHOP_GOODS } from '../../config/content.js';
import { FORGE, MERCHANT } from '../../config/balance.js';
import { KEYS } from '../../game/keys.js';
import { enhanceCost, reforgeCost } from '../../logic/forge.js';
import { el, textEl, watch, watchClass, watchText } from '../dom.js';
import { createItemSlot } from '../item.js';
import { createAnvilCard, createItemPicker } from '../picker.js';
import { itemCard, textCard } from '../card.js';
import { createAction, createPricedRow, createTabs } from '../parts.js';
import { rarityColor } from '../format.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

const TABS = [['goods', t('货物')], ['forge', t('锻造')], ['respec', t('洗点')]];
const GLYPH = { merchant: 'flag', black_market: 'crown' };
const RESPECS = [
  ['faction', t('重修派系'), t('放弃当前派系，重新选择。')],
  ['attributes', t('重置属性'), t('收回全部已分配的属性点，重新分配。')],
];

const shards = (n) => ({ shard: n });
const hasShards = (state, n) => state.resources.shard >= n;

// One stock piece: its slot, its name in its rarity colour (已售出 once bought) and its price.
function createWare(parent, { tip, actions, worn }) {
  const root = el('div', 'ew-ware', parent);
  let item = null;
  const slot = createItemSlot(root, {
    className: 'ew-slot--bag',
    emptyGlyph: 'check',
    tip,
    tipFor: (it) => (it ? itemCard(it, [t('左键 购买')], worn()) : textCard(t('已售出'))),
    onClick: (it) => {
      if (it) actions.buyGear(it.uid);
    },
  });
  const name = el('span', 'ew-ware__name', root);
  const setName = watch((it) => {
    name.textContent = it ? it.name : t('已售出');
    name.style.setProperty('--rc', it ? rarityColor(it.rarity) : 'currentColor');
  });
  const buy = createAction(root, { tip, label: t('购买'), glyphName: 'bag', onClick: () => item && actions.buyGear(item.uid) });
  const setSold = watchClass(root, 'is-sold');
  return (entry, state) => {
    item = entry?.item ?? null;
    slot.set(item);
    setName(item);
    setSold(item === null);
    buy(entry && shards(entry.price), state, entry !== null && hasShards(state, entry.price));
  };
}

function createGoodsTab(parent, ctx) {
  const { tip, actions } = ctx;
  const root = el('div', 'ew-shop', parent);
  const stock = el('section', 'ew-shop__stock', root);
  textEl('h3', 'ew-shop__head', t('装备'), stock);
  const grid = el('div', 'ew-shop__wares', stock);
  let wares = [];
  const restock = createPricedRow(stock, {
    tip, name: t('进新货'), desc: t('换一批新的装备。'), label: t('进货'), glyphName: 'hourglass', onClick: () => actions.restock(),
  });

  const side = el('section', 'ew-shop__side', root);
  textEl('h3', 'ew-shop__head', t('珍品'), side);
  const goods = Object.entries(SHOP_GOODS).map(([id, def]) => createPricedRow(side, {
    tip, icon: id, name: def.name, desc: def.desc, label: t('购买'), glyphName: 'bag', onClick: () => actions.buyGood(id),
  }));
  textEl('h3', 'ew-shop__head', t('补给'), side);
  const supplies = Object.keys(MERCHANT.consumables).map((id) => createPricedRow(side, {
    tip, icon: id, name: CONSUMABLES[id].name, label: t('购买'), glyphName: 'bag', onClick: () => actions.buyConsumable(id),
  }));

  return (m, state) => {
    if (wares.length !== m.stock.length) {
      grid.replaceChildren();
      wares = m.stock.map(() => createWare(grid, ctx));
    }
    m.stock.forEach((entry, k) => wares[k](entry, state));
    restock(shards(m.restock), state, hasShards(state, m.restock));
    m.goods.forEach(({ price }, k) => goods[k](shards(price), state, hasShards(state, price)));
    m.consumables.forEach(({ price }, k) => supplies[k]({ gold: price }, state, state.resources.gold >= price));
  };
}

// Pick a worn or carried item (picker.js), then enhance or reforge it on the anvil.
function createForgeTab(parent, { tip, actions, worn }) {
  const root = el('div', 'ew-forge', parent);
  const pick = el('section', 'ew-forge__pick', root);
  textEl('h3', 'ew-shop__head', t('选择装备'), pick);
  const picker = createItemPicker(pick, { tip, worn, hint: t('左键 放上铁砧') });
  let picked = null; // uid on the anvil

  const anvil = el('section', 'ew-forge__anvil', root);
  textEl('h3', 'ew-shop__head', t('铁砧'), anvil);
  const setCard = createAnvilCard(anvil, worn);
  const enhanceNote = watchText(el('p', 'ew-forge__note', anvil));
  const enhance = createAction(anvil, { tip, label: t('强化'), glyphName: 'upgrade', onClick: () => picked && actions.enhance(picked) });
  const reforgeNote = watchText(el('p', 'ew-forge__note', anvil));
  const reforge = createAction(anvil, { tip, label: t('重铸'), glyphName: 'hammer', onClick: () => picked && actions.reforge(picked) });

  return {
    reset: picker.reset,
    update(state) {
      const item = picker.update(state);
      picked = item?.uid ?? null;
      setCard(item);
      const level = item?.enhance ?? 0;
      const maxed = level >= FORGE.maxEnhance;
      enhanceNote(item === null ? '' : maxed ? t('已强化到最高等级')
        : t('+{from} → +{to}：主属性再 +{pct}%', { from: level, to: level + 1, pct: FORGE.enhancePct }));
      const up = item && !maxed ? enhanceCost(item) : null;
      enhance(up === null ? null : shards(up), state, up !== null && hasShards(state, up));
      const bare = item !== null && item.affixes.length === 0;
      reforgeNote(item === null ? '' : bare ? t('这件装备没有词缀') : t('重新随机全部词缀，强化等级保留。'));
      const re = item && !bare ? reforgeCost(item) : null;
      reforge(re === null ? null : shards(re), state, re !== null && hasShards(state, re));
    },
  };
}

function createRespecTab(parent, { tip, actions }) {
  const root = el('div', 'ew-respec', parent);
  const rows = RESPECS.map(([which, name, desc]) => createPricedRow(root, {
    tip, name, desc, label: t('洗点'), glyphName: 'upgrade', onClick: () => actions.respec(which),
  }));
  textEl('p', 'ew-respec__help', t('每洗一次点，下次的价格都会上涨。'), root);
  return (respec, state) => {
    RESPECS.forEach(([which], k) => rows[k](shards(respec.price), state, respec[which] && hasShards(state, respec.price)));
  };
}

export function createMerchantPanel(parent, { tip, actions, close }) {
  const frame = createFrame(parent, { name: 'merchant', title: t('行商'), glyphName: 'flag', hotkey: KEYS.merchant[0], onClose: close });
  const setShards = watchText(frame.note);
  let worn = null; // state.equipment, for set pieces' cards
  const ctx = { tip, actions, worn: () => worn };

  const tabs = createTabs(frame.tools, frame.body, TABS);
  const { pages } = tabs;
  const updateGoods = createGoodsTab(pages.goods, ctx);
  const forge = createForgeTab(pages.forge, ctx);
  const updateRespec = createRespecTab(pages.respec, ctx);

  const setType = watch((type) => {
    frame.root.dataset.type = type;
    frame.setGlyph(GLYPH[type]);
    frame.setTitle(MERCHANT_NAMES[type]);
  });

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      const m = state.merchant;
      worn = state.equipment;
      if (frame.takeFresh()) {
        tabs.show('goods');
        forge.reset(state);
      }
      setType(m.type);
      setShards(t('夜晶 {n}', { n: state.resources.shard }));
      const tab = tabs.current();
      if (tab === 'goods') updateGoods(m, state);
      else if (tab === 'forge') forge.update(state);
      else updateRespec(m.respec, state);
    },
  };
}
