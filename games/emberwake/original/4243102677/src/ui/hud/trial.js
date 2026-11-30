// Top centre while a Rift trial runs (§4.11): a hanging tag "裂隙试炼 · 第 N 阶 · 第 n/3 波 · 剩余 X 秒"
// over a bar of the time left, and once the guardian rises, its health bar. A trial ends by dusk, so
// this never shows with the night's wave tag.
import { el, textEl, watchClass, watchHidden, watchStyle, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { fillShare, outOf } from '../format.js';
import { t } from '../../i18n/index.js';

const LOW_TIME = 20; // seconds left from which the count turns red

export function createTrial(parent) {
  const root = el('div', 'ew-wave ew-trial', parent);
  const tag = el('div', 'ew-wave__tag', root);
  el('span', 'ew-wave__glyph', tag).append(glyph('rift'));
  textEl('span', 'ew-wave__night', t('裂隙试炼'), tag);
  const setTier = watchText(el('span', 'ew-wave__name', tag));
  const setStage = watchText(el('span', 'ew-wave__left', tag));
  const left = el('span', 'ew-wave__left', tag);
  const count = el('b', 'ew-wave__count', left);
  left.append(t(' 秒'));
  const setCount = watchText(count);
  const setLow = watchClass(root, 'is-low');
  const setTime = watchStyle(el('div', 'ew-trial__fill', el('div', 'ew-trial__time', root)), 'transform');

  const boss = el('div', 'ew-boss', root);
  const head = el('div', 'ew-boss__head', boss);
  head.append(glyph('crown', 'ew-boss__crown'));
  const setName = watchText(textEl('span', 'ew-boss__name', '', head));
  const bar = el('div', 'ew-boss__bar', boss);
  const setFill = watchStyle(el('div', 'ew-boss__fill', bar), 'transform');
  const setNum = watchText(el('span', 'ew-boss__num', bar));
  const setBossHidden = watchHidden(boss);
  const setHidden = watchHidden(root);

  return {
    update({ trial }) {
      setHidden(trial === null);
      if (trial === null) return;
      setTier(t('第 {tier} 阶', trial));
      setStage(trial.stage === 'guardian' ? t('守护者') : t('第 {wave}/{waves} 波', { wave: Math.max(1, trial.wave), waves: trial.waves }));
      setCount(String(Math.ceil(trial.timeLeft)));
      setLow(trial.timeLeft <= LOW_TIME);
      setTime(`scaleX(${fillShare(trial.timeLeft, trial.timeLimit)})`);
      const g = trial.guardian;
      setBossHidden(g === null);
      if (g === null) return;
      setName(g.name);
      setFill(`scaleX(${fillShare(g.hp, g.maxHp)})`);
      setNum(outOf(g.hp, g.maxHp));
    },
  };
}
