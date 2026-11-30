// The keyboard, named once: game.js binds these keys and the HUD's key chips show them. A key is
// written the way its chip reads ('B', 'Tab', 'Esc', and the space bar in the page's language);
// codeOf() gives the KeyboardEvent.code the input layer reports for it. The supply keys and the
// build digits live with their items in the content, so the quick bar and the build menu show the
// same keys.
import { CONSUMABLES } from '../config/content.js';
import { t } from '../i18n/index.js';

const SPACE = t('空格');

export const KEYS = {
  forward: ['W', '↑'],
  left: ['A', '←'],
  back: ['S', '↓'],
  right: ['D', '→'],
  autoAct: [SPACE],
  turnLeft: ['Q'],
  turnRight: ['E'],
  escape: ['Esc'],
  build: ['B'],
  craft: ['C'],
  bag: ['I', 'Tab'],
  eat: [CONSUMABLES.berry.hotkey],
  salve: [CONSUMABLES.salve.hotkey],
  torch: [CONSUMABLES.torch.hotkey],
  guard: ['G'],
  callNight: ['N'],
  chat: ['Enter'],
  merchant: ['M'], // ---- Merchant & gear ----
  // ---- Player progression ----
  cultivate: ['K'],
  // The faction's three actives, in slot order (PLAYER_SKILLS[id].slot indexes this list).
  skills: ['R', 'V', 'X'],
};

const NAMED = { Esc: 'Escape', Tab: 'Tab', Enter: 'Enter', [SPACE]: 'Space', '↑': 'ArrowUp', '←': 'ArrowLeft', '↓': 'ArrowDown', '→': 'ArrowRight' };

// 'B' → 'KeyB', '4' → 'Digit4', 'Esc' → 'Escape'.
export function codeOf(key) {
  if (/^[A-Z]$/.test(key)) return `Key${key}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  if (!(key in NAMED)) throw new Error(`codeOf: no key code for "${key}"`);
  return NAMED[key];
}
