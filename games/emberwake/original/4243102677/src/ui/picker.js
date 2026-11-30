// The worn items, then the bag: click one to put it on the anvil; and the anvil's card. Shared by the
// merchant's 锻造 tab and the smithy's 铁砧 tab. The picked piece is kept by uid, so it stays picked as it is remade or moves
// between the bag and the worn slots, and is dropped once it is gone (sold, salvaged).
import { PLAYER } from '../config/balance.js';
import { el, watch } from './dom.js';
import { createItemSlot } from './item.js';
import { itemCard, textCard } from './card.js';
import { EQUIP_SLOTS } from './format.js';
import { t } from '../i18n/index.js';

export function createItemPicker(parent, { tip, worn, hint }) {
  let picked = null; // uid on the anvil
  const slotOpts = {
    className: 'ew-slot--bag',
    tip,
    tipFor: (item) => (item ? itemCard(item, [hint], worn()) : textCard(t('空位'))),
    onClick: (item) => {
      if (item) picked = item.uid;
    },
  };
  const wornRow = el('div', 'ew-forge__worn', parent);
  const wornSlots = EQUIP_SLOTS.map(() => createItemSlot(wornRow, slotOpts));
  const bagGrid = el('div', 'ew-forge__bag', parent);
  const bagSlots = Array.from({ length: PLAYER.bagSlots }, () => createItemSlot(bagGrid, slotOpts));

  const mark = (slot, item) => {
    slot.set(item);
    slot.root.classList.toggle('is-picked', item !== null && item.uid === picked);
  };

  return {
    // Starts on the worn weapon.
    reset(state) {
      picked = state.equipment.weapon?.uid ?? null;
    },
    // Marks the slots and returns the picked item, or null.
    update(state) {
      const items = [...EQUIP_SLOTS.map((s) => state.equipment[s]), ...state.bag].filter(Boolean);
      const item = items.find((it) => it.uid === picked) ?? null;
      if (item === null) picked = null;
      EQUIP_SLOTS.forEach((s, k) => mark(wornSlots[k], state.equipment[s]));
      state.bag.forEach((it, k) => mark(bagSlots[k], it));
      return item;
    },
  };
}

// The item on the anvil, in the tooltip's card; returns its setter.
export function createAnvilCard(parent, worn) {
  const box = el('div', 'ew-forge__card', parent);
  return watch((item) => {
    box.replaceChildren(item ? itemCard(item, [], worn()) : textCard(t('铁砧空着'), [t('从左侧选择一件装备')]));
  });
}
