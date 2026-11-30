// A row of material chips such as [木材 5/12] [燧石 2/2]: what you have over what it takes,
// red when short. The chips are rebuilt only when the set of materials changes.
import { CONSUMABLES, RESOURCES } from '../config/content.js';
import { el, watchClass, watchText } from './dom.js';
import { artImg, iconUrl } from './art.js';
import { textCard } from './card.js';
import { haveOf } from './format.js';

const materialName = (key) => (RESOURCES[key] ?? CONSUMABLES[key]).name;

function createChip(parent, key, tip) {
  const root = el('span', 'ew-chip', parent);
  root.append(artImg(iconUrl(key), 'ew-chip__icon'));
  const setText = watchText(el('span', 'ew-chip__n', root));
  const setShort = watchClass(root, 'is-short');
  tip.set(root, () => textCard(materialName(key)));
  return (have, need) => {
    setText(`${have}/${need}`);
    setShort(have < need);
  };
}

export function createCost(parent, tip) {
  const root = el('div', 'ew-cost', parent);
  let keys = '';
  let chips = [];
  return {
    root,
    update(cost, state) {
      const next = Object.keys(cost).join();
      if (next !== keys) {
        keys = next;
        root.replaceChildren();
        chips = Object.keys(cost).map((key) => ({ key, set: createChip(root, key, tip) }));
      }
      for (const chip of chips) chip.set(haveOf(state, chip.key), cost[chip.key]);
    },
  };
}
