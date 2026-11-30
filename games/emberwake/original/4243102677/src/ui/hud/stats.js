// Round stat badges: health (heart), hunger (stomach) and the heart fire's fuel (flame).
// Each one fills like a flask, shows its number and pulses when it runs low. Health flashes on
// a hit and fuel bumps when wood goes in, except on the first values of a run.
import { el, pulse, watchClass, watchStyle, watchText } from '../dom.js';
import { textCard } from '../card.js';
import { glyph } from '../glyphs.js';
import { fillShare, isLow, outOf } from '../format.js';
import { FIRE, PLAYER } from '../../config/balance.js';
import { t } from '../../i18n/index.js';

const BADGES = [
  {
    key: 'hp', glyph: 'heart', name: t('生命'),
    desc: t('倒下后会在薪火旁复苏，消耗 {fuel} 燃料。', { fuel: PLAYER.respawnFuelCost }),
    read: (s) => [s.player.hp, s.player.maxHp],
  },
  {
    key: 'hunger', glyph: 'stomach', name: t('饱食'),
    desc: t('吃得饱时缓慢恢复生命，饿肚子会持续掉血。按 F 进食。'),
    read: (s) => [s.player.hunger, s.player.maxHunger],
  },
  {
    key: 'fuel', glyph: 'flame', name: t('薪火燃料'),
    desc: t('按住左键为薪火添柴。燃料越少，火光照得越近；低于 {low} 时告急，燃尽即告失败。', { low: FIRE.lowFuelWarning }),
    read: (s) => [s.fire.fuel, s.fire.maxFuel],
  },
];

const HURT = [
  { transform: 'scale(1)', filter: 'none' },
  { transform: 'scale(1.12)', filter: 'drop-shadow(0 0 0.6rem rgba(255,60,40,.9))' },
  { transform: 'scale(1)', filter: 'none' },
];
const BUMP = [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }];

function createBadge(parent, def, tip) {
  const root = el('div', `ew-badge ew-badge--${def.key}`, parent);
  const well = el('div', 'ew-badge__well', root);
  const setFill = watchStyle(el('div', 'ew-badge__fill', well), 'transform');
  root.append(glyph(def.glyph, 'ew-badge__glyph'));
  const setNum = watchText(el('span', 'ew-badge__num', root));
  const setLow = watchClass(root, 'is-low');
  let value = 0;
  let max = 1;
  let last = 0;

  tip.set(root, () => textCard(`${def.name} ${outOf(value, max)}`, [def.desc]));

  return (state, animate) => {
    [value, max] = def.read(state);
    setFill(`scaleY(${fillShare(value, max)})`);
    setNum(String(Math.ceil(value)));
    setLow(isLow(def.key, value, max));
    if (animate && def.key === 'hp' && value <= last - 1) pulse(root, HURT, 320);
    if (animate && def.key === 'fuel' && value >= last + 1) pulse(root, BUMP);
    last = value;
  };
}

export function createStats(parent, tip) {
  const root = el('div', 'ew-badges', parent);
  const badges = BADGES.map((def) => createBadge(root, def, tip));
  let settled = false;
  return {
    update(state) {
      for (const update of badges) update(state, settled);
      settled = true;
    },
    reset() {
      settled = false;
    },
  };
}
