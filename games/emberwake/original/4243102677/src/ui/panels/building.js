// The selected building (right side, under the stat badges): durability, what it does now and
// at the next level, and the upgrade / repair / demolish actions. Everything shown comes from
// state.selection, which the game refreshes from sim.buildingInfo() every frame.
import { BUILDINGS } from '../../config/content.js';
import { BUILD } from '../../config/balance.js';
import { el, textEl, watch } from '../dom.js';
import { CATEGORY_GLYPHS } from '../glyphs.js';
import { artImg, iconUrl } from '../art.js';
import { buildingStats, percent } from '../format.js';
import { createAction, createConfirmButton, createMeter } from '../parts.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

function levelPips(parent, level, maxLevel) {
  const pips = el('span', 'ew-pips', parent);
  for (let k = 1; k <= maxLevel; k++) el('i', k <= level ? 'is-on' : '', pips);
}

export function createBuildingPanel(parent, { tip, actions, close }) {
  const frame = createFrame(parent, { name: 'building', title: '', glyphName: 'tower', onClose: close });
  const top = el('div', 'ew-bld', frame.body);
  const art = el('span', 'ew-bld__art', top);
  const info = el('div', 'ew-bld__info', top);
  const setDurability = createMeter(info, 'ew-meter--hp');
  const now = el('p', 'ew-bld__stat', info);
  const next = el('p', 'ew-bld__next', frame.body);

  let entityId = null; // the selected building, refreshed from state.selection every frame
  const acts = el('div', 'ew-bld__actions', frame.body);
  const upgrade = createAction(acts, { tip, label: t('升级'), glyphName: 'upgrade', onClick: () => actions.upgradeBuilding(entityId) });
  const repair = createAction(acts, { tip, label: t('修理'), glyphName: 'hammer', onClick: () => actions.repairBuilding(entityId) });

  const demolishRow = el('div', 'ew-bld__demolish', frame.body);
  const demolish = createConfirmButton(demolishRow, {
    className: 'ew-btn--danger',
    glyphName: 'demolish',
    label: t('拆除'),
    confirmLabel: t('确认拆除'),
    onConfirm: () => actions.demolishBuilding(entityId),
  });
  textEl('span', 'ew-bld__refund', t('返还 {share} 材料', { share: percent(BUILD.refund) }), demolishRow);

  // Header, art and stat lines change only with the building or its level.
  const setIdentity = watch((key) => {
    const [kind, level, maxLevel] = key.split(':');
    const def = BUILDINGS[kind];
    const lv = Number(level);
    const max = Number(maxLevel);
    frame.setTitle(def.name);
    frame.note.replaceChildren();
    if (max > 1) levelPips(frame.note, lv, max);
    frame.setGlyph(CATEGORY_GLYPHS[def.category]);
    art.replaceChildren(artImg(iconUrl(kind), 'ew-bld__img'));
    now.textContent = buildingStats(kind, lv);
    next.hidden = lv >= max;
    if (lv < max) next.textContent = t('升至 {level} 级：{stats}', { level: lv + 1, stats: buildingStats(kind, lv + 1) });
  });

  return {
    open() {
      demolish.disarm();
      frame.open();
    },
    close() {
      demolish.disarm();
      frame.close();
    },
    update(state) {
      frame.takeFresh();
      const sel = state.selection;
      entityId = sel.entityId;
      setIdentity(`${sel.kind}:${sel.level}:${sel.maxLevel}`);
      setDurability(sel.hp, sel.maxHp);
      upgrade(sel.upgradeCost, state, sel.canUpgrade);
      repair(sel.repairCost, state, sel.canRepair);
    },
  };
}
