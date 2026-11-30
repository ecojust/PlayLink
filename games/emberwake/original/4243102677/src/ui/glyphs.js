// Hand-drawn UI glyphs (32×32). They fill with currentColor; paths marked .g2 take a
// second tone from the CSS variable --g2, so one glyph can show a lit core or a crossbar.
import { fromMarkup } from './dom.js';

const round = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

const PATHS = {
  heart: '<path d="M16 27.8C9.2 23 3.5 18.2 3.8 11.5 4 7.3 7 4.3 10.7 4.4c2.3.1 4.1 1.4 5.3 3.5 1.3-2.1 3.1-3.6 5.6-3.6 3.7 0 6.7 3.1 6.6 7.3-.2 6.6-6 11.4-12.2 16.2z"/>',
  stomach: '<path d="M12 2.5h3.6v5.1c2-1.4 5-1.7 7.6-.5 4.2 2 5.8 7.1 4.5 12.1-1.4 5.7-6.5 9.4-12.1 9.2-3-.1-5.4-1.4-7-3.1l-2.2.6c-1.6.4-3-.4-3.2-1.7-.2-1.4.8-2.4 2.2-2.6l3.5-.6c2.1-.2 3.5-1.6 3.5-3.8z"/>'
    + '<path class="g2" d="M18.8 11.6c2.7.2 4.6 2.3 4.4 5.2" fill="none" stroke-width="1.8" stroke-linecap="round"/>',
  flame: '<path d="M16.3 2.4c.8 4.6 5.6 7.5 7.9 12.6 2.8 6.3-.9 13.6-8.2 13.6-6.9 0-11-5.7-8.9-11.8 1.1-3.2 3.5-4.9 4.1-8.4 2.4 1.7 3.1 4.4 3.1 6.5 2-2.6 2.7-7.3 2-12.5z"/>'
    + '<path class="g2" d="M16 15.6c.4 2.6 3.7 3.9 3.9 7 .2 2.8-1.8 4.7-4.1 4.7-2.6 0-4.2-2-3.8-4.5.4-2.2 2.5-3.1 4-7.2z"/>',
  sun: '<circle cx="16" cy="16" r="6.2"/>'
    + `<path ${round} stroke-width="2.4" d="M16 2.8v4.4M16 24.8v4.4M2.8 16h4.4M24.8 16h4.4M6.7 6.7l3.1 3.1M22.2 22.2l3.1 3.1M6.7 25.3l3.1-3.1M22.2 9.8l3.1-3.1"/>`,
  moon: '<path d="M14.46 5.11A11 11 0 1 0 26.29 19.89 9.5 9.5 0 0 1 14.46 5.11z"/>',
  fullmoon: '<circle cx="16" cy="16" r="11"/>'
    + '<circle class="g2" cx="12.4" cy="12.2" r="2.7"/><circle class="g2" cx="19.6" cy="19.4" r="3.3"/>'
    + '<circle class="g2" cx="20.4" cy="10.4" r="1.5"/><circle class="g2" cx="10.8" cy="20.4" r="1.4"/>',
  skull: '<path fill-rule="evenodd" d="M16 3.4c-6.5 0-11.2 4.5-11.2 10.4 0 3.4 1.5 5.8 3.7 7.3v3.7c0 1.1.9 2 2 2h1.3v-2.7h2v2.7h4.4v-2.7h2v2.7h1.3c1.1 0 2-.9 2-2v-3.7c2.2-1.5 3.7-3.9 3.7-7.3C27.2 7.9 22.5 3.4 16 3.4zM11.6 11.2a2.9 2.9 0 1 1 0 5.8 2.9 2.9 0 0 1 0-5.8zm8.8 0a2.9 2.9 0 1 1 0 5.8 2.9 2.9 0 0 1 0-5.8zM16 17.6l1.6 2.8h-3.2z"/>',
  check: `<path ${round} stroke-width="3.4" d="M6 16.8c2.6 1.8 4.7 4 6.3 6.9C15.6 15.6 20.3 9.8 27.2 5.4"/>`,
  close: `<path ${round} stroke-width="3" d="M8.4 8.2c5.2 4.6 10.1 10.3 15.4 15.8M23.8 8c-5.4 5-10.6 10.6-15.6 16"/>`,
  lock: `<path ${round} stroke-width="2.6" d="M10.5 14v-3.4c0-3.3 2.4-5.9 5.5-5.9s5.5 2.6 5.5 5.9V14"/><rect x="7.5" y="13.5" width="17" height="13" rx="2.2"/>`,
  sword: '<path d="M28.5 3.5 27.6 8 14.8 20.8 11.2 17.2 24 4.4z"/>'
    + `<path ${round} stroke-width="2.6" d="M8.6 15 17 23.4"/><path ${round} stroke-width="2.4" d="M12.4 19.6 6.2 25.8"/>`
    + '<circle cx="5" cy="27" r="2.2"/>',
  shield: '<path fill-rule="evenodd" d="M16 3.2c3.4 2.3 7 3.3 10.8 3.3-.2 10.6-3.7 17.6-10.8 22.3C8.9 24.1 5.4 17.1 5.2 6.5c3.8 0 7.4-1 10.8-3.3zm0 3.4c-2.6 1.6-5.4 2.4-8.3 2.6.4 8.3 3.2 13.8 8.3 17.6 5.1-3.8 7.9-9.3 8.3-17.6-2.9-.2-5.7-1-8.3-2.6z"/>'
    + '<path d="M14.8 8h2.4v17h-2.4zM9 13.6h14v2.4H9z"/>',
  amulet: `<path ${round} stroke-width="2" stroke-dasharray="2.2 1.8" d="M9.2 3.5c.4 5.4 3 9.2 6.8 10.3 3.8-1.1 6.4-4.9 6.8-10.3"/>`
    + '<path d="M16 13.2l5.6 5.4L16 28.5l-5.6-9.9z"/><path class="g2" d="M16 13.2l2 5.4-2 9.9-2-9.9z"/>',
  bag: `<path ${round} stroke-width="2.4" d="M11.8 9.6c0-3.4 1.9-5.8 4.2-5.8s4.2 2.4 4.2 5.8"/>`
    + '<path d="M6.8 10.8c.2-.9 1-1.5 1.9-1.5h14.6c.9 0 1.7.6 1.9 1.5l2.3 13.6c.4 2.3-1.4 4.3-3.7 4.3H8.2c-2.3 0-4.1-2-3.7-4.3z"/>'
    + '<path class="g2" d="M8 14.2c5.2 2.4 10.8 2.4 16 0" fill="none" stroke-width="1.8" stroke-linecap="round"/>',
  hammer: '<rect x="4.3" y="5.55" width="14" height="6.5" rx="1.4" transform="rotate(-45 11.3 8.8)"/>'
    + '<rect x="17" y="6.7" width="3.4" height="19" rx="1.5" transform="rotate(-45 18.7 16.2)"/>',
  torch: '<path d="M14.1 16h3.8l-.6 13.2c0 .6-.6 1-1.3 1s-1.3-.4-1.3-1z"/><rect x="13.3" y="14.2" width="5.4" height="2.8" rx=".9"/>'
    + '<path d="M16.2 1.8c.5 3.1 3.6 4.8 4.5 7.9.8 3-1.4 4.8-4.7 4.8s-5.3-1.9-4.5-4.6c.5-1.7 1.7-2.5 2.2-4.4 1.1.9 1.5 2.3 1.5 3.3 1.1-1.6 1.4-4 1-7z"/>'
    + '<path class="g2" d="M16.1 8.6c.2 1.3 1.8 2 1.9 3.5 0 1.3-.9 2.1-2 2.1-1.2 0-2-.9-1.8-2.1.2-1.1 1.2-1.5 1.9-3.5z"/>',
  arms: `<path ${round} stroke-width="2.2" d="M5.6 27.4 24.6 8.4"/>`
    + '<path d="M21.8 7.4c1.6-2.4 4-3.8 7-4.2-.4 3-1.8 5.4-4.2 7z"/>'
    + '<circle cx="11.6" cy="18.8" r="7.2"/><circle class="g2" cx="11.6" cy="18.8" r="2.2"/>',
  palisade: '<path d="M3.2 28V10l2.4-4 2.4 4v18zM9.6 28V8.4l2.4-4 2.4 4V28zM16 28V9.4l2.4-4 2.4 4V28zM22.4 28V11l2.4-4 2.4 4v17z"/>'
    + '<path class="g2" d="M2.4 13.6h26.4v2.2H2.4zM2.4 21.2h26.4v2.2H2.4z"/>',
  tower: '<path d="M9.6 29 11 13.6H9.2V5.8h3v2.6h2.3V5.8h3v2.6h2.3V5.8h3v7.8H21L22.4 29z"/><path class="g2" d="M14.6 16.4h2.8v4.8h-2.8z"/>',
  temple: '<path d="M16 3.4 28.2 11H3.8z"/><path d="M5 12.6h22v2.2H5z"/>'
    + '<path d="M6.6 16.2h2.8v9H6.6zM12.2 16.2H15v9h-2.8zM17 16.2h2.8v9H17zM22.6 16.2h2.8v9h-2.8z"/><path d="M4 26.4h24v2.6H4z"/>',
  upgrade: `<path ${round} stroke-width="3" d="M8 17l8-7.6 8 7.6M8 24.4l8-7.6 8 7.6"/>`,
  demolish: '<path d="M3.6 9h11.6l-2.2 5.2 3 3.2-2.2 5.6H3.6zM18 9h10.4v14H17.2l2.1-5.4-3-3.2z"/>',
  crown: '<path d="M4.6 23.6 3.4 9.8l6.8 5.4L16 5.6l5.8 9.6 6.8-5.4-1.2 13.8z"/><path d="M5 25.4h22v2.8H5z"/>',
  rift: `<path ${round} stroke-width="2.6" d="M16 5.2c6.6 0 11.4 4.9 11.4 10.8 0 5.2-4 9.2-9.1 9.2-4.2 0-7.3-3.1-7.3-6.9 0-3.1 2.4-5.5 5.3-5.5 2.4 0 4.1 1.8 4.1 3.9"/>`,
  hero: '<circle cx="16" cy="9.6" r="5.2"/><path d="M5.8 28.4c.6-6.6 4.9-10.6 10.2-10.6s9.6 4 10.2 10.6z"/>',
  flag: `<path ${round} stroke-width="2.4" d="M8.4 4v25"/><path d="M9.4 5.2h15.4l-3.6 4.8 3.6 4.8H9.4z"/>`,
  alert: '<path fill-rule="evenodd" d="M16 3.2c1 0 1.8.5 2.3 1.4l10.6 19.6c1 1.8-.3 4-2.3 4H5.4c-2 0-3.3-2.2-2.3-4L13.7 4.6c.5-.9 1.3-1.4 2.3-1.4zm-1.7 8.4.5 8.2h2.4l.5-8.2zm1.7 10.2a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/>',
  arrow: `<path ${round} stroke-width="2.4" d="M5.6 26.4 22.4 9.6"/>`
    + '<path d="M28.6 3.4 26.4 13.8 18.2 5.6z"/>'
    + '<path d="M3.2 21.4 7.4 20.6 11.4 24.6 10.6 28.8 7.6 27.2 7.4 24.6 4.8 24.4z"/>',
  volley: `<path ${round} stroke-width="2" d="M4.6 17.4 17 5M9.8 22.6 22.2 10.2M15 27.8 27.4 15.4"/>`
    + '<path d="M21.6 1.4 19.8 8.8 14.2 3.2zM26.8 6.6 25 14 19.4 8.4zM31.2 12.6 29.4 20 23.8 14.4z"/>',
  snowflake: `<path ${round} stroke-width="2.4" d="M16 3.2v25.6M4.9 9.6l22.2 12.8M4.9 22.4l22.2-12.8"/>`
    + `<path ${round} stroke-width="2" d="M12.6 4.8 16 8.2l3.4-3.4M12.6 27.2 16 23.8l3.4 3.4M4.2 14l4.6-1.2L7.6 8.2M27.8 18l-4.6 1.2 1.2 4.6M4.2 18l4.6 1.2-1.2 4.6M27.8 14l-4.6-1.2 1.2-4.6"/>`,
  shard: '<path d="M28.4 3.6 20.8 16.8 5.2 28.2 15.2 11.8z"/>'
    + '<path class="g2" d="M25.6 6.4 18.8 14.6 17.6 13.4z"/>',
  hourglass: `<path ${round} stroke-width="2.4" d="M8 3.6h16M8 28.4h16"/>`
    + '<path d="M9.6 5.4h12.8c0 5-2.8 8-5 10.6 2.2 2.6 5 5.6 5 10.6H9.6c0-5 2.8-8 5-10.6-2.2-2.6-5-5.6-5-10.6z"/>'
    + '<path class="g2" d="M12.6 24.4c.6-2.4 2.2-3.8 3.4-5 1.2 1.2 2.8 2.6 3.4 5z"/>',
};

// Menu categories (recipe and building category ids never collide).
export const CATEGORY_GLYPHS = {
  tools: 'hammer', survival: 'torch', arms: 'arms', defense: 'palisade', towers: 'tower', structures: 'temple',
};

export const hasGlyph = (name) => Object.hasOwn(PATHS, name);

export function glyph(name, className = '') {
  return fromMarkup(
    `<svg class="ew-glyph ${className}" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${PATHS[name]}</svg>`,
  );
}
