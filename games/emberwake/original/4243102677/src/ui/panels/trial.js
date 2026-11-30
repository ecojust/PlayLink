// A Rift altar (裂隙祭坛), opened by clicking it (§4.11): its focus, the tier its trial is taken at (the
// player steps it between the day's floor and the altar's top), the day's affixes, what the trial sends
// and gives, and the button that starts it, off with the reason when the game would refuse. Everything
// shown comes from state.altar, which the game refreshes from sim.altarInfo() every frame.
import { MONSTERS, ELITE_AFFIXES, ALTAR_FOCI } from '../../config/content.js';
import { el, textEl, button, watch, watchClass, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { rewardLine } from '../format.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

function row(parent, label) {
  const line = el('p', 'ew-altar__row', parent);
  textEl('span', 'ew-altar__label', label, line);
  return watchText(textEl('span', 'ew-altar__value', '', line));
}

export function createTrialPanel(parent, { actions, close }) {
  const frame = createFrame(parent, { name: 'trial', title: t('裂隙祭坛'), glyphName: 'rift', onClose: close });
  const focus = textEl('p', 'ew-altar__focus', '', frame.body);
  const gives = textEl('p', 'ew-altar__desc', '', frame.body);
  const desc = textEl('p', 'ew-altar__desc', '', frame.body);
  const tierLine = el('p', 'ew-altar__row ew-altar__tier', frame.body);
  textEl('span', 'ew-altar__label', t('阶位'), tierLine);
  const stepper = el('span', 'ew-altar__stepper', tierLine);
  let altar = null;
  const down = button('ew-btn ew-altar__step', '−', () => actions.pickAltarTier(altar.id, altar.tier - 1), stepper);
  const setTierText = watchText(textEl('span', 'ew-altar__value', '', stepper));
  const up = button('ew-btn ew-altar__step', '+', () => actions.pickAltarTier(altar.id, altar.tier + 1), stepper);
  down.setAttribute('aria-label', t('降低阶位'));
  up.setAttribute('aria-label', t('提高阶位'));
  const setAffixes = row(frame.body, t('词缀'));
  const setWaves = row(frame.body, t('怪物'));
  const setGuardian = row(frame.body, t('守护者'));
  const setReward = row(frame.body, t('奖励'));
  const foot = el('div', 'ew-altar__foot', frame.root); // under the body, so the button stays in view while the body scrolls
  const setNote = watchText(textEl('p', 'ew-altar__note', '', foot));
  const btn = button('ew-btn ew-btn--primary ew-altar__btn', glyph('rift', 'ew-btn__glyph'), () => actions.startTrial(altar.id), foot);
  textEl('span', 'ew-btn__label', t('开启试炼'), btn);
  const setOff = watchClass(btn, 'is-off');

  // The altar's lines change only when the altar or its tier does.
  const setHead = watch((key) => {
    const tier = key.split(':')[1];
    const f = ALTAR_FOCI[altar.focus];
    frame.note.textContent = t('第 {tier} 阶', { tier });
    focus.textContent = f.name;
    focus.style.setProperty('--focus', f.color);
    gives.textContent = f.desc;
    desc.textContent = t('在屏障中击退三波怪物，再击败守护者。限时 {time} 秒；倒下、超时或黄昏降临都算失败。', { time: altar.timeLimit });
  });

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      frame.takeFresh();
      altar = state.altar;
      const a = altar;
      setHead(`${a.id}:${a.tier}`);
      setTierText(t('第 {tier} 阶（{floor}–{top}）', { tier: a.tier, floor: a.floor, top: a.top }));
      down.disabled = a.tier <= a.floor;
      up.disabled = a.tier >= a.top;
      setAffixes(a.affixes.length > 0 ? a.affixes.map((id) => ELITE_AFFIXES[id].name).join(t('、')) : t('无'));
      setWaves(t('{sizes} 只', { sizes: a.plan.waves.join(' / ') }));
      const names = a.plan.guardians.map((id) => MONSTERS[id].name).join(' / ');
      setGuardian(a.plan.awakened ? t('{names}（觉醒）', { names }) : names);
      setReward(rewardLine(a.rewards));
      setNote(a.refusal ?? '');
      setOff(a.refusal !== null);
    },
  };
}
