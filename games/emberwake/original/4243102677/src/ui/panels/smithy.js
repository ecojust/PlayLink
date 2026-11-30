// The smithy (锻炉), opened by clicking it: its durability and repair in the header, then two tabs:
//   打造  each line's first piece, forged from ore;
//   铁砧  pick a worn or carried item (picker.js), then 合成 it into the next tier of its line or 淬炼
//         it one rarity up with any one of the ores its rarity takes.
// Every button stays clickable when short: the game answers with its reason.
import { BUILDINGS, RARITIES, SMITHY_RECIPES } from '../../config/content.js';
import { TEMPER } from '../../config/balance.js';
import { BASES } from '../../logic/items.js';
import { tierClosed } from '../../logic/smithy.js';
import { el, textEl, watchText } from '../dom.js';
import { createAnvilCard, createItemPicker } from '../picker.js';
import { createAction, createDurability, createPricedRow, createTabs } from '../parts.js';
import { FORGED_FIRSTS, anvilOffer, baseInfo, canAfford } from '../format.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

const TABS = [['forge', t('打造')], ['anvil', t('铁砧')]];
const MAX_TEMPER_ORES = Math.max(...TEMPER.steps.map((step) => step.ores.length)); // a button per ore

function createForgeTab(parent, { tip, actions }) {
  const root = el('div', 'ew-smithy__forge', parent);
  const rows = FORGED_FIRSTS.map((id) => {
    const { iconId, name, desc, stat } = baseInfo(id);
    return createPricedRow(root, { tip, icon: iconId, name, stat, desc, label: t('打造'), glyphName: 'hammer', onClick: () => actions.forgeGear(id) });
  });
  textEl('p', 'ew-smithy__help', t('打造出的装备可在铁砧上合成为更高品阶。'), root);
  return (state) => {
    FORGED_FIRSTS.forEach((id, k) => rows[k](SMITHY_RECIPES[id].cost, state, canAfford(SMITHY_RECIPES[id].cost, state)));
  };
}

function upgradeNote(item, upgrade, day) {
  if (upgrade !== null) return tierClosed(upgrade.base, day) ?? t('合成为{name}：词缀与强化保留。', { name: BASES[upgrade.base].name });
  return BASES[item.base].smithy === undefined ? t('只有锻炉打造的装备能合成') : t('已是这一系的最高品阶');
}

function createAnvilTab(parent, { tip, actions, worn }) {
  const root = el('div', 'ew-forge', parent);
  const pick = el('section', 'ew-forge__pick', root);
  textEl('h3', 'ew-shop__head', t('选择装备'), pick);
  const picker = createItemPicker(pick, { tip, worn, hint: t('左键 放上铁砧') });
  let picked = null; // uid on the anvil
  let ores = []; // the ores the picked item's tempering takes, in button order

  const anvil = el('section', 'ew-forge__anvil', root);
  textEl('h3', 'ew-shop__head', t('铁砧'), anvil);
  const setCard = createAnvilCard(anvil, worn);
  const setUpgradeNote = watchText(el('p', 'ew-forge__note', anvil));
  const upgrade = createAction(anvil, { tip, label: t('合成'), glyphName: 'upgrade', onClick: () => picked && actions.upgradeGear(picked) });
  const setTemperNote = watchText(el('p', 'ew-forge__note', anvil));
  const tempers = Array.from({ length: MAX_TEMPER_ORES }, (_, k) => createAction(anvil, {
    tip, label: t('淬炼'), glyphName: 'flame', onClick: () => picked && actions.temper(picked, ores[k]),
  }));

  return {
    reset: picker.reset,
    update(state) {
      const item = picker.update(state);
      picked = item?.uid ?? null;
      setCard(item);
      const offer = item && anvilOffer(item);
      setUpgradeNote(item === null ? '' : upgradeNote(item, offer.upgrade, state.day));
      const up = offer?.upgrade ?? null;
      upgrade(up && up.cost, state, up !== null && tierClosed(up.base, state.day) === null && canAfford(up.cost, state));
      const tempering = offer?.temper ?? null;
      setTemperNote(item === null ? '' : tempering === null ? t('品质已无法再淬炼')
        : t('淬炼为{rarity}品质，追加一条词缀。', { rarity: RARITIES[tempering.rarity].name }));
      ores = tempering?.ores.map(({ ore }) => ore) ?? [];
      tempers.forEach((set, k) => {
        const cost = tempering?.ores[k]?.cost ?? null;
        set(cost, state, cost !== null && canAfford(cost, state));
      });
    },
  };
}

export function createSmithyPanel(parent, { tip, actions, close }) {
  const frame = createFrame(parent, { name: 'smithy', title: BUILDINGS.smithy.name, glyphName: 'hammer', onClose: close });
  let entityId = null; // the smithy, refreshed from state.selection every frame
  const setDurability = createDurability(frame.tools, { tip, onRepair: () => actions.repairBuilding(entityId) });
  let worn = null; // state.equipment, for set pieces' cards
  const ctx = { tip, actions, worn: () => worn };

  const tabs = createTabs(frame.tools, frame.body, TABS);
  const updateForge = createForgeTab(tabs.pages.forge, ctx);
  const anvil = createAnvilTab(tabs.pages.anvil, ctx);

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      worn = state.equipment;
      if (frame.takeFresh()) {
        tabs.show('forge');
        anvil.reset(state);
      }
      const sel = state.selection;
      entityId = sel.entityId;
      setDurability(sel, state);
      if (tabs.current() === 'forge') updateForge(state);
      else anvil.update(state);
    },
  };
}
