// The parchment frame every panel sits in: a torn-edge sheet with an ink header (glyph, title,
// optional tools such as the temple's durability and repair, an optional note such as
// "英雄 2/3") and a close button.
//
// A panel is hidden until its first update after open(), so it never flashes the content of
// the last time it was shown. Panel modules call frame.open() / frame.close() and check
// frame.takeFresh() in update() to know when to rebuild.
import { el, textEl, button } from '../dom.js';
import { glyph } from '../glyphs.js';

export function createFrame(parent, { name, title, glyphName, hotkey, onClose }) {
  const root = el('section', `ew-panel ew-panel--${name}`, parent);
  root.hidden = true;
  const head = el('header', 'ew-panel__head', root);
  let icon = glyph(glyphName, 'ew-panel__glyph');
  head.append(icon);
  const titleNode = textEl('h2', 'ew-panel__title', title, head);
  const tools = el('div', 'ew-panel__tools', head);
  const note = el('span', 'ew-panel__note', head);
  if (hotkey) textEl('kbd', 'ew-key ew-panel__key', hotkey, head);
  button('ew-panel__close', glyph('close'), onClose, head);
  const body = el('div', 'ew-panel__body', root);
  let fresh = false;

  return {
    root,
    body,
    tools,
    note,
    setTitle(text) {
      titleNode.textContent = text;
    },
    setGlyph(name) {
      const next = glyph(name, 'ew-panel__glyph');
      icon.replaceWith(next);
      icon = next;
    },
    open() {
      fresh = true;
    },
    close() {
      fresh = false;
      root.hidden = true;
    },
    // True once after each open(): the caller rebuilds its content, then the frame shows.
    takeFresh() {
      if (!fresh) return false;
      fresh = false;
      root.hidden = false;
      return true;
    },
  };
}
