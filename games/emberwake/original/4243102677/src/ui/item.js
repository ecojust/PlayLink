// Item slots for the quick bar, the bag and the equipment column.
import { button, textEl } from './dom.js';
import { artImg, itemIconUrl } from './art.js';
import { glyph } from './glyphs.js';
import { itemCard, textCard } from './card.js';
import { LEGENDARY } from '../config/content.js';
import { SLOT_NAMES, rarityColor } from './format.js';
import { t } from '../i18n/index.js';

const EMPTY_GLYPH = { weapon: 'sword', armor: 'shield', trinket: 'amulet' };

// A square slot that shows one item or an empty placeholder glyph, with the forge's +N in a corner.
// set(item) only touches the DOM when another item object arrives: items are immutable, and the
// forge remakes one under the same uid as a new object.
// options: { className, emptyGlyph (optional), tip, tipFor(item) -> Node, onClick(item),
//            onContext(item) (optional, the right-click action) }
export function createItemSlot(parent, { className, emptyGlyph, tip, tipFor, onClick, onContext }) {
  let item = null;
  let icon = null;
  let plus = null;
  const placeholder = emptyGlyph ? glyph(emptyGlyph, 'ew-slot__empty') : '';
  const root = button(`ew-slot ${className}`, placeholder, () => onClick(item), parent);
  if (onContext) {
    root.dataset.rightClick = ''; // index.js plays the press click for these right clicks
    root.addEventListener('contextmenu', () => onContext(item));
  }
  tip.set(root, () => tipFor(item));

  return {
    root,
    set(next) {
      if (next === item) return;
      item = next;
      icon?.remove();
      icon = next ? artImg(itemIconUrl(next), 'ew-slot__icon') : null;
      if (icon) root.append(icon);
      plus?.remove();
      plus = next?.enhance ? textEl('span', 'ew-slot__plus', `+${next.enhance}`, root) : null;
      root.classList.toggle('has-item', Boolean(next));
      root.classList.toggle('is-legendary', Boolean(next) && next.rarity === LEGENDARY);
      if (next) root.style.setProperty('--rc', rarityColor(next.rarity));
      else root.style.removeProperty('--rc');
      tip.refresh(root);
    },
  };
}

// An equipment slot, in the quick bar and in the bag: the worn item's card with this slot's hints,
// or 「武器栏 · 尚未装备」 and how to fill it. options: { className, tip, hints, emptyHints (optional),
// worn() (the equipment, for set pieces' cards), onClick(item), onContext(item) (optional) }
export function createGearSlot(parent, slot, { className, tip, hints, emptyHints = [], worn, onClick, onContext }) {
  return createItemSlot(parent, {
    className,
    emptyGlyph: EMPTY_GLYPH[slot],
    tip,
    tipFor: (item) => (item ? itemCard(item, hints, worn())
      : textCard(t('{slot}栏', { slot: SLOT_NAMES[slot] }), [t('尚未装备，在背包中左键点击装备即可穿戴')], emptyHints)),
    onClick,
    onContext,
  });
}
