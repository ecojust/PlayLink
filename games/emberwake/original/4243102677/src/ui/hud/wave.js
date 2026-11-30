// Top centre during dusk and night: a hanging tag "第 N 夜 · 名称 · 剩余 X", and on a boss night
// the boss's health bar with a tick at each of its rage phases (wave.boss.phases, shares of max hp; an
// awakened boss may have more). A pale trail behind the fill shows the damage just dealt.
import { el, textEl, pulse, watch, watchClass, watchHidden, watchStyle, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { fillShare, nightName, outOf } from '../format.js';
import { t } from '../../i18n/index.js';

const SHAKE = [
  { transform: 'translateX(0)' }, { transform: 'translateX(-0.15rem)' },
  { transform: 'translateX(0.12rem)' }, { transform: 'translateX(0)' },
];

function createBossBar(parent) {
  const root = el('div', 'ew-boss', parent);
  const head = el('div', 'ew-boss__head', root);
  head.append(glyph('crown', 'ew-boss__crown'));
  const setName = watchText(textEl('span', 'ew-boss__name', '', head));
  const bar = el('div', 'ew-boss__bar', root);
  const setTrail = watchStyle(el('div', 'ew-boss__trail', bar), 'transform');
  const setFill = watchStyle(el('div', 'ew-boss__fill', bar), 'transform');
  const num = el('span', 'ew-boss__num', bar);
  const setNum = watchText(num);
  const setHidden = watchHidden(root);
  let last = null;
  let phases = null, ticks = [], setTicks = [];

  // The ticks of this boss's phases, under the numbers; rebuilt when another boss takes the bar.
  function placeTicks(next) {
    for (const tick of ticks) tick.remove();
    ticks = next.map((at) => {
      const tick = el('i', 'ew-boss__tick');
      tick.style.left = `${at * 100}%`;
      bar.insertBefore(tick, num);
      return tick;
    });
    setTicks = ticks.map((tick) => watchClass(tick, 'is-passed'));
    phases = next;
  }

  return (boss) => {
    setHidden(boss === null);
    if (boss === null) {
      last = null;
      return;
    }
    if (boss.phases !== phases) placeTicks(boss.phases);
    const s = fillShare(boss.hp, boss.maxHp);
    if (last !== null && s < last) pulse(bar, SHAKE, 180);
    last = s;
    setName(boss.name);
    setFill(`scaleX(${s})`);
    setTrail(`scaleX(${s})`);
    phases.forEach((at, k) => setTicks[k](s <= at));
    setNum(outOf(boss.hp, boss.maxHp));
  };
}

export function createWave(parent) {
  const root = el('div', 'ew-wave', parent);
  const tag = el('div', 'ew-wave__tag', root);
  const moon = el('span', 'ew-wave__glyph', tag);
  const setGlyph = watch((name) => moon.replaceChildren(glyph(name)));
  const setNight = watchText(textEl('span', 'ew-wave__night', '', tag));
  const setName = watchText(textEl('span', 'ew-wave__name', '', tag));
  const left = el('span', 'ew-wave__left', tag);
  left.append(t('剩余 '));
  const count = el('b', 'ew-wave__count', left);
  const setCount = watchText(count);
  const setClear = watchClass(tag, 'is-clear');
  const setBoss = watchClass(root, 'is-boss');
  const setBlood = watchClass(root, 'is-blood');
  const setHidden = watchHidden(root);
  const setBossBar = createBossBar(root);
  let lastLeft = null;

  return {
    update(state) {
      const onWatch = state.phase === 'dusk' || state.phase === 'night';
      setHidden(!onWatch);
      if (!onWatch) {
        lastLeft = null;
        return;
      }
      const { wave } = state;
      const n = wave.alive + wave.remaining;
      if (lastLeft !== null && n < lastLeft) pulse(count, [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }]);
      lastLeft = n;
      setGlyph(wave.boss ? 'skull' : state.clock.bloodMoon ? 'fullmoon' : 'moon');
      setNight(nightName(wave.night));
      setName(wave.name);
      setCount(String(n));
      setClear(state.phase === 'night' && n === 0);
      setBoss(wave.boss !== null);
      setBlood(state.clock.bloodMoon);
      setBossBar(wave.boss);
    },
  };
}
