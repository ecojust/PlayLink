// The day clock (top right): a dial split into day / dusk / night / dawn, a hand that
// sweeps it, 「第 N 天」 in the middle, and a moon at night that turns red on a blood moon.
import { el, fromMarkup, watch, watchClass, watchText } from '../dom.js';
import { textCard } from '../card.js';
import { glyph } from '../glyphs.js';
import { CALL_NIGHT, PHASES, PHASE_NAMES, dayName, dialHand, dialSegments, phaseLine } from '../format.js';
import { t } from '../../i18n/index.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const RING_R = 36;
const HAND_STEPS = 4; // hand positions per degree

const PHASE_TIPS = {
  day: t('采集、建造、制作。入夜前加固防线。'),
  dusk: t('裂隙正在林间张开，怪物即将来袭。'),
  night: t('守住薪火，直到本夜的怪物全部倒下。'),
  dawn: t('黎明驱散了黑暗。'),
};
const CALL_NIGHT_HINT = t('按 N {what}', { what: CALL_NIGHT });

const DIAL = `
<svg class="ew-clock__dial" viewBox="0 0 100 100" aria-hidden="true">
  <circle class="ew-clock__back" cx="50" cy="50" r="48"/>
  <g class="ew-clock__segs" transform="rotate(-90 50 50)"></g>
  <circle class="ew-clock__face-bg" cx="50" cy="50" r="26.5"/>
  <g class="ew-clock__hand">
    <path d="M50 26.5 L47.6 11.5 L50 3.5 L52.4 11.5 Z"/>
    <circle cx="50" cy="12" r="2.3"/>
  </g>
</svg>`;

function circle(parent, className) {
  const node = document.createElementNS(SVG_NS, 'circle');
  node.setAttribute('class', className);
  node.setAttribute('cx', '50');
  node.setAttribute('cy', '50');
  node.setAttribute('r', String(RING_R));
  node.setAttribute('pathLength', '1');
  parent.append(node);
  return node;
}

export function createClock(parent, tip) {
  const root = el('div', 'ew-clock', parent);
  const dial = fromMarkup(DIAL);
  root.append(dial);
  const segsGroup = dial.querySelector('.ew-clock__segs');
  const hand = dial.querySelector('.ew-clock__hand');

  const arcs = PHASES.map((phase) => circle(segsGroup, `ew-clock__seg ew-clock__seg--${phase}`));
  const ticks = PHASES.map(() => circle(segsGroup, 'ew-clock__tick'));

  const face = el('div', 'ew-clock__face', root);
  face.append(glyph('sun', 'ew-clock__sun'), glyph('moon', 'ew-clock__moon'));
  const setDay = watchText(el('b', 'ew-clock__day', face));
  const setLine = watchText(el('div', 'ew-clock__line', root));

  const setPhase = watch((phase) => { root.dataset.phase = phase; });
  const setBlood = watchClass(root, 'is-blood');
  const setHand = watch((deg) => { hand.setAttribute('transform', `rotate(${deg} 50 50)`); });
  const shares = [NaN, NaN, NaN, NaN];

  let phaseNow = 'day';
  tip.set(root, () => textCard(PHASE_NAMES[phaseNow], [PHASE_TIPS[phaseNow]], phaseNow === 'day' ? [CALL_NIGHT_HINT] : []));

  function layoutSegments(clock) {
    dialSegments(clock).forEach(({ start, share }, k) => {
      arcs[k].setAttribute('stroke-dasharray', `${share} 1`);
      arcs[k].setAttribute('stroke-dashoffset', String(-start));
      ticks[k].setAttribute('stroke-dasharray', '0.008 1');
      ticks[k].setAttribute('stroke-dashoffset', String(0.004 - start));
    });
  }

  return {
    update(state) {
      const { clock, phase } = state;
      let changed = false;
      PHASES.forEach((p, k) => {
        if (shares[k] !== clock[p]) {
          shares[k] = clock[p];
          changed = true;
        }
      });
      if (changed) layoutSegments(clock);
      const turn = dialHand(clock, phase, state.phaseTime, state.phaseDuration);
      setHand(Math.round(turn * 360 * HAND_STEPS) / HAND_STEPS);
      phaseNow = phase;
      setPhase(phase);
      setBlood(clock.bloodMoon);
      setDay(dayName(state.day));
      setLine(phaseLine(state));
    },
  };
}
