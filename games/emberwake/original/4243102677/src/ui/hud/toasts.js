// Stacked toasts above the hint bar, newest at the bottom. A toast repeated while it is still
// showing (clicking an unaffordable recipe twice) folds into one with a "×N" counter.
// Lifetimes run on the frame dt, so toasts wait while the game is paused.
import { el, textEl, pulse } from '../dom.js';
import { glyph } from '../glyphs.js';
import { LEGENDARY } from '../../config/content.js';
import { rarityColor } from '../format.js';

const LIFE = { info: 3.2, warn: 4.5, loot: 3.8, error: 2.6 };
const GLYPH = { info: 'flame', warn: 'alert', loot: 'bag', error: 'close' };
const SOUND = { info: 'toast', warn: 'toast', loot: null, error: 'ui_error' }; // loot: the view plays the pickup
const FADE = 0.35; // seconds of fade-out at the end of a toast's life
const MAX = 5;
const BUMP = [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }];

// sound(name) plays an interface sound; every toast but loot chimes, repeats included.
export function createToasts(parent, sound) {
  const root = el('div', 'ew-toasts', parent);
  const live = [];

  function remove(toast) {
    toast.node.remove();
    live.splice(live.indexOf(toast), 1);
  }

  return {
    // rarity (an index into RARITIES) is optional and colors a loot toast like the item it announces.
    push(text, kind, rarity) {
      if (SOUND[kind]) sound(SOUND[kind]);
      const last = live.at(-1);
      if (last && last.text === text && last.kind === kind && last.left > FADE) {
        last.count++;
        last.counter.textContent = `×${last.count}`;
        last.left = LIFE[kind];
        pulse(last.node, BUMP);
        return;
      }
      const node = el('div', `ew-toast ew-toast--${kind}`, root);
      if (rarity !== undefined) {
        node.style.setProperty('--rc', rarityColor(rarity));
        node.classList.add('has-rarity');
        node.classList.toggle('is-legendary', rarity === LEGENDARY);
      }
      node.append(glyph(GLYPH[kind], 'ew-toast__glyph'));
      textEl('span', 'ew-toast__text', text, node);
      const counter = el('span', 'ew-toast__count', node);
      live.push({ node, counter, text, kind, count: 1, left: LIFE[kind], out: false });
      if (live.length > MAX) remove(live[0]);
    },

    // A new run starts with no toasts left over from the last one.
    clear() {
      for (const toast of live) toast.node.remove();
      live.length = 0;
    },

    update(dt) {
      for (const toast of live.slice()) {
        toast.left -= dt;
        if (toast.left <= 0) {
          remove(toast);
        } else if (toast.left <= FADE && !toast.out) {
          toast.out = true;
          toast.node.classList.add('is-out');
        }
      }
    },
  };
}
