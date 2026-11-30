// The night / boss / dawn card near the top of the screen: a large brush title, a subtitle,
// the night's new enemies and skills, and portraits of the newcomers. It fades out on its own
// after DURATION seconds of game time; a new banner replaces the one showing.
import { el, textEl } from '../dom.js';
import { glyph } from '../glyphs.js';
import { artImg, portraitUrl } from '../art.js';
import { splitLead } from '../format.js';

const DURATION = 5.2;
const FADE = 0.6;
const GLYPH = { night: 'moon', boss: 'skull', dawn: 'sun' };

function content({ title, subtitle, lines, kind, portraits = [] }) {
  const card = el('div', `ew-banner__card ew-banner--${kind}`);
  const crest = el('div', 'ew-banner__crest', card);
  crest.append(glyph(GLYPH[kind], 'ew-banner__glyph'));
  textEl('h2', 'ew-banner__title', title, card);
  textEl('p', 'ew-banner__subtitle', subtitle, card);
  if (portraits.length > 0) {
    const row = el('div', 'ew-banner__portraits', card);
    for (const id of portraits) {
      const frame = el('span', 'ew-banner__portrait', row);
      frame.append(artImg(portraitUrl(id), 'ew-banner__img'));
    }
  }
  if (lines.length > 0) {
    const list = el('ul', 'ew-banner__lines', card);
    for (const line of lines) {
      const { lead, rest } = splitLead(line);
      const li = el('li', 'ew-banner__line', list);
      if (lead) textEl('span', 'ew-banner__lead', lead, li);
      textEl('span', 'ew-banner__text', rest, li);
    }
  }
  return card;
}

export function createBanner(parent) {
  const root = el('div', 'ew-banner', parent);
  root.hidden = true;
  let left = 0;
  let out = false;

  function hide() {
    root.hidden = true;
    root.replaceChildren();
  }

  return {
    show(opts) {
      root.replaceChildren(content(opts));
      root.classList.remove('is-out');
      root.hidden = false;
      left = DURATION;
      out = false;
    },

    clear: hide,

    update(dt) {
      if (root.hidden) return;
      left -= dt;
      if (left <= 0) {
        hide();
      } else if (left <= FADE && !out) {
        out = true;
        root.classList.add('is-out');
      }
    },
  };
}
