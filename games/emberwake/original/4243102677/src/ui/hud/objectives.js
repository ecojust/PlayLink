// Objective tracker (left, under the resources): the day-one goals as a pinned note with ink
// checkboxes. The list is rebuilt only when a goal's text or done state changes; a goal that
// was just ticked off gets a short stamp animation.
import { el, textEl, watchHidden } from '../dom.js';
import { glyph } from '../glyphs.js';
import { t } from '../../i18n/index.js';

function sameList(shown, objectives) {
  if (shown.length !== objectives.length) return false;
  for (let k = 0; k < shown.length; k++) {
    if (shown[k].text !== objectives[k].text || shown[k].done !== objectives[k].done) return false;
  }
  return true;
}

function row({ text, done }, fresh) {
  const li = el('li', `ew-goal${done ? ' is-done' : ''}${fresh ? ' is-fresh' : ''}`);
  const box = el('span', 'ew-goal__box', li);
  if (done) box.append(glyph('check', 'ew-goal__check'));
  textEl('span', 'ew-goal__text', text, li);
  return li;
}

export function createObjectives(parent) {
  const root = el('section', 'ew-goals', parent);
  textEl('h3', 'ew-goals__title', t('目标'), root);
  const list = el('ul', 'ew-goals__list', root);
  const setHidden = watchHidden(root);
  let shown = null;

  return {
    update(state) {
      const { objectives } = state;
      setHidden(objectives.length === 0);
      if (shown && sameList(shown, objectives)) return;
      const wasDone = new Set(shown ? shown.filter((o) => o.done).map((o) => o.text) : []);
      list.replaceChildren(...objectives.map((o) => row(o, shown !== null && o.done && !wasDone.has(o.text))));
      shown = objectives.map(({ text, done }) => ({ text, done }));
    },
  };
}
