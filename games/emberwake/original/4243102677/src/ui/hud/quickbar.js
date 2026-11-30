// The quick bar (bottom centre) in a dark wooden frame: equipped weapon / armor / trinket,
// the four consumables with counts and hotkeys, and the bag button.
import { CONSUMABLES } from '../../config/content.js';
import { PLAYER } from '../../config/balance.js';
import { el, textEl, button, pulse, watchClass, watchStyle, watchText } from '../dom.js';
import { artImg, iconUrl } from '../art.js';
import { glyph } from '../glyphs.js';
import { createGearSlot } from '../item.js';
import { textCard } from '../card.js';
import { EQUIP_SLOTS, fillShare, fmtClock } from '../format.js';
import { t } from '../../i18n/index.js';

const USABLE = ['berry', 'meat', 'salve', 'torch'];
const BUMP = [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }];

function createUseSlot(parent, id, { tip, actions }) {
  const def = CONSUMABLES[id];
  const root = button(`ew-slot ew-slot--bar ew-use ew-use--${id}`, artImg(iconUrl(id), 'ew-slot__icon'),
    () => actions.useConsumable(id), parent);
  const count = el('span', 'ew-slot__count', root);
  const setCount = watchText(count);
  textEl('kbd', 'ew-key ew-slot__key', def.hotkey, root);
  const setEmpty = watchClass(root, 'is-empty');
  tip.set(root, () => textCard(def.name, [def.desc], [t('快捷键 {key}', { key: def.hotkey })]));
  let last = null;
  return (n, animate) => {
    if (n === last) return;
    if (animate && n > last) pulse(count, BUMP);
    last = n;
    setCount(String(n));
    setEmpty(n === 0);
  };
}

// The lit torch glows and shows how long it keeps burning.
function createTorchTimer(slot) {
  const bar = el('span', 'ew-torchbar', slot);
  const setBar = watchStyle(el('span', 'ew-torchbar__fill', bar), 'transform');
  const setTime = watchText(el('span', 'ew-torchbar__time', slot));
  const setLit = watchClass(slot, 'is-lit');
  return (torch) => {
    setLit(torch.lit);
    if (!torch.lit) return;
    setBar(`scaleX(${fillShare(torch.remaining, CONSUMABLES.torch.burn)})`);
    setTime(fmtClock(torch.remaining));
  };
}

export function createQuickbar(parent, { tip, actions, toggleBag }) {
  const root = el('div', 'ew-quickbar', parent);

  let worn = null; // state.equipment, for set pieces' cards
  const gear = el('div', 'ew-quickbar__group', root);
  const equipSlots = EQUIP_SLOTS.map((slot) => createGearSlot(gear, slot, {
    className: 'ew-slot--bar',
    tip,
    hints: [t('左键 打开行囊'), t('右键 卸下')],
    emptyHints: [t('左键 打开行囊')],
    worn: () => worn,
    onClick: toggleBag,
    onContext: (item) => {
      if (item) actions.unequip(slot);
    },
  }));

  el('span', 'ew-quickbar__sep', root);
  const supplies = el('div', 'ew-quickbar__group', root);
  const useSlots = USABLE.map((id) => createUseSlot(supplies, id, { tip, actions }));
  const setTorch = createTorchTimer(supplies.lastElementChild);

  el('span', 'ew-quickbar__sep', root);
  const bag = button('ew-slot ew-slot--bar ew-bagbtn', glyph('bag', 'ew-bagbtn__glyph'), toggleBag, root);
  const setBagCount = watchText(el('span', 'ew-slot__count', bag));
  textEl('kbd', 'ew-key ew-slot__key', 'I', bag);
  const setBagFull = watchClass(bag, 'is-full');
  tip.set(bag, () => textCard(t('行囊'), [t('查看装备与背包')], [t('快捷键 I 或 Tab')]));
  let settled = false; // the first counts of a run appear without a bump

  return {
    update(state) {
      worn = state.equipment;
      EQUIP_SLOTS.forEach((slot, k) => equipSlots[k].set(state.equipment[slot]));
      USABLE.forEach((id, k) => useSlots[k](state.consumables[id], settled));
      settled = true;
      setTorch(state.player.torch);
      let used = 0;
      for (const item of state.bag) if (item) used++;
      setBagCount(`${used}/${PLAYER.bagSlots}`);
      setBagFull(used === PLAYER.bagSlots);
    },
    reset() {
      settled = false;
    },
  };
}
