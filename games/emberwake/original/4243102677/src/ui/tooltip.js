// One floating tooltip for the whole UI. An element opts in with tip.set(node, build):
// build() returns the tooltip's content and runs each time the pointer enters the node,
// so the tooltip always shows current data.
import { el } from './dom.js';

const GAP = 16;
const EDGE = 8;

export function createTooltip(root) {
  const box = el('div', 'ew-tip', root);
  const builders = new WeakMap();
  let owner = null;
  let width = 0;
  let height = 0;
  let pointerX = 0;
  let pointerY = 0;

  function place() {
    let left = pointerX + GAP;
    let top = pointerY + GAP;
    if (left + width > innerWidth - EDGE) left = pointerX - GAP - width;
    if (top + height > innerHeight - EDGE) top = pointerY - GAP - height;
    box.style.transform = `translate(${Math.max(EDGE, left)}px, ${Math.max(EDGE, top)}px)`;
  }

  function render() {
    box.replaceChildren(builders.get(owner)());
    box.classList.add('is-on');
    width = box.offsetWidth;
    height = box.offsetHeight;
    place();
  }

  function hide() {
    owner = null;
    box.classList.remove('is-on');
  }

  root.addEventListener('pointerover', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    const node = e.target.closest('[data-tip]');
    if (node === owner) return;
    if (!node) return hide();
    owner = node;
    render();
  });
  root.addEventListener('pointerout', (e) => {
    if (owner && !owner.contains(e.relatedTarget)) hide();
  });
  root.addEventListener('pointermove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    if (owner) place();
  });

  return {
    set(node, build) {
      node.dataset.tip = '';
      builders.set(node, build);
    },
    // Rebuilds the tooltip when `node` is hovered and its data changed underneath the pointer.
    refresh(node) {
      if (owner === node) render();
    },
    hide,
  };
}
