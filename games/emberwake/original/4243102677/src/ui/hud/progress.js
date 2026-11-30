// The player's level strip over the quick bar: the level in a seal, the experience through the
// current level, and an ember dot on the seal while attribute or skill points wait to be spent.
// A click on the seal opens the 修行 panel (K).
import { KEYS } from '../../game/keys.js';
import { el, textEl, button, watchClass, watchText } from '../dom.js';
import { textCard } from '../card.js';
import { createMeter } from '../parts.js';
import { levelXp, pointsLine } from '../format.js';
import { t } from '../../i18n/index.js';

export function createProgress(parent, { tip, onOpen }) {
  const root = el('div', 'ew-progress', parent);
  const seal = button('ew-progress__seal', textEl('span', 'ew-progress__lv', t('等级'), null), onOpen, root);
  const setLevel = watchText(textEl('span', 'ew-progress__n', '', seal));
  const setPending = watchClass(seal, 'has-points');
  const setXp = createMeter(root, 'ew-meter--xp ew-progress__xp');
  let last = null;
  tip.set(seal, () => {
    const lines = [levelXp(last).text];
    const points = pointsLine(last);
    if (points) lines.push(t('可分配：{points}', { points }));
    return textCard(t('{level} 级', { level: last.level }), lines, [t('快捷键 {key}', { key: KEYS.cultivate[0] })]);
  });

  return {
    update(state) {
      const pr = state.progress;
      last = pr;
      setLevel(String(pr.level));
      setPending(pr.points > 0 || pr.skillPoints > 0 || pr.canChooseFaction);
      const xp = levelXp(pr);
      setXp(xp.value, xp.max, xp.text);
    },
  };
}
