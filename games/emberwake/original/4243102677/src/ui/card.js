// Tooltip cards. Every tooltip in the HUD is one of these two shapes.
import { el, textEl } from './dom.js';
import { itemSubtitle, rarityColor } from './format.js';
import { setSummary } from '../logic/sets.js';
import { t } from '../i18n/index.js';

// A title, description lines and (dimmer, italic) hint lines such as "快捷键 F".
export function textCard(title, lines = [], hints = []) {
  const card = el('div', 'ew-card');
  textEl('div', 'ew-card__name', title, card);
  for (const line of lines) textEl('div', 'ew-card__desc', line, card);
  for (const hint of hints) textEl('div', 'ew-card__hint', hint, card);
  return card;
}

// An item: name in its rarity color, "稀有 · 武器 · 物品等级 4", the sim's stat lines, then hints.
// Given the player's equipment (`worn`), a set piece adds its set: the pieces worn of it and both
// bonuses, the active ones lit.
export function itemCard(item, hints = [], worn = null) {
  const card = el('div', 'ew-card ew-card--item');
  card.style.setProperty('--rc', rarityColor(item.rarity));
  textEl('div', 'ew-card__name', item.name, card);
  textEl('div', 'ew-card__sub', itemSubtitle(item), card);
  const lines = el('ul', 'ew-card__lines', card);
  // A legendary's flavor text arrives quoted as the last line.
  item.tooltip.lines.forEach((line, k, all) => {
    textEl('li', item.legendary && k === all.length - 1 ? 'is-flavor' : '', line, lines);
  });
  const set = worn && setSummary(item, worn);
  if (set) {
    const box = el('div', 'ew-card__set', card);
    textEl('div', 'ew-card__setname', t('{name}套装 · 已穿戴 {owned}/{size}', set), box);
    for (const b of set.bonuses) {
      textEl('div', b.active ? 'ew-card__bonus is-on' : 'ew-card__bonus', t('{pieces} 件：{desc}', b), box);
    }
  }
  for (const hint of hints) textEl('div', 'ew-card__hint', hint, card);
  return card;
}
