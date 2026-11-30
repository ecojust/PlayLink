// The end screens, 薪火熄灭了 (game over) and 长夜终结 (victory). Both show what happened, the
// run's numbers and the ways on; victory also offers the endless nights.
import { el, textEl, button } from '../dom.js';
import { glyph } from '../glyphs.js';
import { artImg, itemIconUrl } from '../art.js';
import { itemCard } from '../card.js';
import { nightReached, rarityColor, runNote } from '../format.js';
import { t } from '../../i18n/index.js';

const COPY = {
  gameover: { glyphName: 'skull', title: t('薪火熄灭了'), text: t('最后一缕火光散去，黑暗吞没了营地。') },
  victory: { glyphName: 'sun', title: t('长夜终结'), text: t('永夜之主倒下了，第一缕晨光照进林间。') },
};
const ENDLESS_NOTE = t('无尽模式：长夜不再终结。\n每过一夜，所有怪物都会多一个精英词缀，数量也越来越多。');

function stat(parent, glyphName, label, value) {
  const row = el('div', 'ew-end__stat', parent);
  row.append(glyph(glyphName, 'ew-end__glyph'));
  textEl('dt', 'ew-end__label', label, row);
  el('dd', 'ew-end__value', row).append(value);
}

// The best item of the run with its icon, named in its rarity colour; hovering shows its card.
function bestItem(item, tip) {
  if (item === null) return textEl('span', 'ew-end__none', t('无'));
  const node = el('span', 'ew-end__item');
  node.style.setProperty('--rc', rarityColor(item.rarity));
  el('span', 'ew-end__icon', node).append(artImg(itemIconUrl(item), 'ew-end__img'));
  textEl('span', 'ew-end__name', item.name, node);
  tip.set(node, () => itemCard(item));
  return node;
}

// kind: 'gameover' | 'victory'. ctx: { tip, actions, restart(), toTitle(difficulty, hero) }.
export function createEndScreen(parent, kind, { tip, actions, restart, toTitle }) {
  const copy = COPY[kind];
  const root = el('section', `ew-screen ew-screen--end ew-screen--${kind}`, parent);
  const sheet = el('div', 'ew-sheet ew-end', root);

  const head = el('header', 'ew-end__head', sheet);
  el('span', 'ew-end__crest', head).append(glyph(copy.glyphName, 'ew-end__crestglyph'));
  textEl('h2', 'ew-end__title', copy.title, head);
  textEl('p', 'ew-end__text', copy.text, head);
  const note = el('p', 'ew-end__note', head);

  const stats = el('dl', 'ew-end__stats', sheet);
  if (kind === 'victory') textEl('p', 'ew-end__endless', ENDLESS_NOTE, sheet);

  let difficulty = null;
  let hero = null;
  const foot = el('footer', 'ew-sheet__foot', sheet);
  const choice = (glyphName, label, primary, onClick) => {
    const btn = button(`ew-btn${primary ? ' ew-btn--primary ew-btn--big' : ''}`, glyph(glyphName, 'ew-btn__glyph'), onClick, foot);
    textEl('span', 'ew-btn__label', label, btn);
  };
  choice('flag', t('返回标题'), false, () => toTitle(difficulty, hero));
  choice('rift', t('重新开始'), kind === 'gameover', restart);
  if (kind === 'victory') choice('moon', t('继续无尽模式'), true, () => actions.continueEndless());

  return {
    root,
    // summary: the sim's run stats { kills, daysSurvived, heroesSummoned, bestItem, night, difficulty, hero }.
    show(summary) {
      ({ difficulty, hero } = summary);
      note.textContent = `${runNote(hero, difficulty)} · ${nightReached(summary.night)}`;
      stats.replaceChildren();
      stat(stats, 'sun', t('存活天数'), String(summary.daysSurvived));
      stat(stats, 'sword', t('击杀'), String(summary.kills));
      stat(stats, 'hero', t('召唤英雄'), String(summary.heroesSummoned));
      stat(stats, 'crown', t('最佳战利品'), bestItem(summary.bestItem, tip));
    },
  };
}
