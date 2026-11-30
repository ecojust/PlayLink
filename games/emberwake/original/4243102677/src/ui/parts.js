// Small controls shared by panels and screens: key chips, meters, priced actions and rows, a building's
// durability strip, confirm buttons, one-of-several choices and tabs.
import { el, textEl, button, watchClass, watchHidden, watchStyle, watchText } from './dom.js';
import { glyph } from './glyphs.js';
import { artImg, iconUrl } from './art.js';
import { createCost } from './cost.js';
import { fillShare, isLow, isMouseWord, outOf } from './format.js';
import { t } from '../i18n/index.js';

// A key as it appears in running text, [G] or [左键]: mouse words in the brush face.
export const keyChip = (word, parent) =>
  textEl('kbd', isMouseWord(word) ? 'ew-key ew-key--mouse' : 'ew-key', word, parent);

// A bar with its numbers inside, e.g. durability "320 / 480". className picks the colour
// (ew-meter--hp, ew-meter--xp, ew-meter--skill); a health bar reddens where the player's health
// badge pulses (isLow).
export function createMeter(parent, className) {
  const root = el('div', `ew-meter ${className}`, parent);
  const setFill = watchStyle(el('div', 'ew-meter__fill', root), 'transform');
  const setText = watchText(el('span', 'ew-meter__num', root));
  const setLow = watchClass(root, 'is-low');
  return (value, max, text = outOf(value, max)) => {
    setFill(`scaleX(${fillShare(value, max)})`);
    setText(text);
    setLow(isLow('hp', value, max));
  };
}

// A cost row with its button, e.g. [木材 8/8] [石料 3/10] (升级). The button stays clickable
// when the cost is short: the game answers with its reason. A null price hides the row.
export function createAction(parent, { tip, label, glyphName, onClick }) {
  const root = el('div', 'ew-action', parent);
  const cost = createCost(root, tip);
  const btn = button('ew-btn ew-action__btn', glyph(glyphName, 'ew-btn__glyph'), onClick, root);
  textEl('span', 'ew-btn__label', label, btn);
  const setHidden = watchHidden(root);
  const setOff = watchClass(btn, 'is-off');
  return (price, state, ready) => {
    setHidden(price === null);
    if (price === null) return;
    cost.update(price, state);
    setOff(!ready);
  };
}

// A row with an icon, a name, a stat line and a line of description, and a priced button; any of icon,
// stat and desc may be left out. Returns the button's setter (createAction).
export function createPricedRow(parent, { tip, icon, name, stat, desc, label, glyphName, onClick }) {
  const root = el('div', 'ew-good', parent);
  if (icon) root.append(artImg(iconUrl(icon), 'ew-good__icon'));
  const text = el('div', 'ew-good__text', root);
  textEl('b', 'ew-good__name', name, text);
  if (stat) textEl('p', 'ew-good__stat', stat, text);
  if (desc) textEl('p', 'ew-good__desc', desc, text);
  return createAction(root, { tip, label, glyphName, onClick });
}

// A panel header's durability bar and repair button for the selected building (state.selection).
export function createDurability(parent, { tip, onRepair }) {
  const root = el('div', 'ew-durability', parent);
  textEl('span', 'ew-durability__label', t('耐久'), root);
  const setDurability = createMeter(root, 'ew-meter--hp');
  const repair = createAction(root, { tip, label: t('修理'), glyphName: 'hammer', onClick: onRepair });
  return (sel, state) => {
    setDurability(sel.hp, sel.maxHp);
    repair(sel.repairCost, state, sel.canRepair);
  };
}

// How long anything that asks twice (demolish, restart, salvaging a legendary) waits for the second click.
export const CONFIRM_SECONDS = 3;

// A button that asks twice: the first click arms it (the label turns into confirmLabel) for
// CONFIRM_SECONDS, and a second click in that time runs onConfirm. For demolish and restart.
export function createConfirmButton(parent, { className, glyphName, label, confirmLabel, onConfirm }) {
  let timer = 0;
  const root = button(`ew-btn ${className}`, glyph(glyphName, 'ew-btn__glyph'), () => {
    if (timer) {
      disarm();
      onConfirm();
      return;
    }
    root.classList.add('is-armed');
    text.textContent = confirmLabel;
    timer = setTimeout(disarm, CONFIRM_SECONDS * 1000);
  }, parent);
  const text = textEl('span', 'ew-btn__label', label, root);

  function disarm() {
    clearTimeout(timer);
    timer = 0;
    root.classList.remove('is-armed');
    text.textContent = label;
  }

  return { root, disarm };
}

// Mutually exclusive buttons, such as the difficulty cards and the quality switch.
// options: [[id, content]]. A click lights its button and calls onPick(id); the returned
// set(id) lights one without calling back.
export function createChoice(parent, className, options, onPick) {
  const root = el('div', className, parent);
  root.setAttribute('role', 'radiogroup');
  const buttons = options.map(([id, content]) => {
    const node = button(`${className}__opt`, content, () => {
      set(id);
      onPick(id);
    }, root);
    node.setAttribute('role', 'radio');
    return [id, node];
  });

  function set(id) {
    for (const [key, node] of buttons) {
      node.classList.toggle('is-on', key === id);
      node.setAttribute('aria-checked', String(key === id));
    }
  }

  return set;
}

// Tabs in a panel's header, each over a page in its body. tabs: [[id, label]]. show(id) lights its tab
// and shows its page; the first is shown until then.
export function createTabs(head, body, tabs) {
  const row = el('div', 'ew-seg ew-tabs', head);
  row.setAttribute('role', 'tablist');
  const buttons = new Map(tabs.map(([id, label]) => [id, button('ew-seg__opt', label, () => show(id), row)]));
  const pages = Object.fromEntries(tabs.map(([id]) => [id, el('div', 'ew-tabs__page', body)]));
  let current = null;

  function show(id) {
    current = id;
    for (const [key, node] of buttons) {
      node.classList.toggle('is-on', key === id);
      node.setAttribute('aria-selected', String(key === id));
    }
    for (const [key, page] of Object.entries(pages)) page.hidden = key !== id;
  }
  show(tabs[0][0]);

  return { pages, show, current: () => current };
}
