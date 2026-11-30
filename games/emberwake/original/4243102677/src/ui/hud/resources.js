// Resource counters (top left). A counter bumps green when it grows and red when it is spent;
// the first values of a run appear without a bump.
import { RESOURCES } from '../../config/content.js';
import { el, pulse, watchClass, watchText } from '../dom.js';
import { textCard } from '../card.js';
import { artImg, iconUrl } from '../art.js';

const GAIN = [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', color: '#bff0a0' }, { transform: 'scale(1)' }];
const SPEND = [{ transform: 'scale(1)' }, { transform: 'scale(0.8)', color: '#ff8a70' }, { transform: 'scale(1)' }];

function createCounter(parent, id, tip) {
  const root = el('div', 'ew-res', parent);
  root.append(artImg(iconUrl(id), 'ew-res__icon'));
  const num = el('span', 'ew-res__n', root);
  const setNum = watchText(num);
  const setZero = watchClass(root, 'is-zero');
  let last = null;
  tip.set(root, () => textCard(RESOURCES[id].name, [RESOURCES[id].desc]));
  return (n, animate) => {
    if (n === last) return;
    if (animate) pulse(num, n > last ? GAIN : SPEND, 320);
    last = n;
    setNum(String(n));
    setZero(n === 0);
  };
}

export function createResources(parent, tip) {
  const root = el('div', 'ew-resources', parent);
  const counters = Object.keys(RESOURCES).map((id) => [id, createCounter(root, id, tip)]);
  let settled = false;
  return {
    update(state) {
      for (const [id, set] of counters) set(state.resources[id], settled);
      settled = true;
    },
    reset() {
      settled = false;
    },
  };
}
