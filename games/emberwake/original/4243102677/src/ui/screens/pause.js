// The pause screen: graphics quality, volumes, the controls, a restart that asks twice, and
// resume. Esc also resumes, but the game handles that key.
import { DEFAULT_QUALITY, QUALITY } from '../../render/quality.js';
import { KEYS } from '../../game/keys.js';
import { DEFAULT_VOLUMES } from '../../audio/graph.js';
import { el, textEl, button } from '../dom.js';
import { glyph } from '../glyphs.js';
import { createChoice, createConfirmButton, keyChip } from '../parts.js';
import { runNote } from '../format.js';
import { createControls } from './controls.js';
import { t } from '../../i18n/index.js';

const QUALITY_NAMES = { low: t('低'), medium: t('中'), high: t('高') };
const VOLUME_NAMES = { master: t('主音量'), music: t('音乐'), sfx: t('音效'), ambience: t('环境音') };

// A labelled 0–100% range input; the ink fill up to the thumb follows the value.
function createSlider(parent, label, value, onInput) {
  const row = el('label', 'ew-slider', parent);
  textEl('span', 'ew-slider__label', label, row);
  const input = el('input', 'ew-slider__input', row);
  input.type = 'range';
  input.min = '0';
  input.max = '100';
  input.value = String(Math.round(value * 100));
  const num = el('span', 'ew-slider__num', row);
  const show = () => {
    num.textContent = `${input.value}%`;
    input.style.setProperty('--v', `${input.value}%`);
  };
  show();
  input.addEventListener('input', () => {
    show();
    onInput(Number(input.value) / 100);
  });
}

// ctx: { actions, restart() }.
export function createPauseScreen(parent, { actions, restart }) {
  const root = el('section', 'ew-screen ew-screen--pause', parent);
  const sheet = el('div', 'ew-sheet ew-pause', root);

  const head = el('header', 'ew-sheet__head', sheet);
  head.append(glyph('hourglass', 'ew-sheet__glyph'));
  textEl('h2', 'ew-sheet__title', t('暂停'), head);
  const note = el('span', 'ew-sheet__note', head);

  const body = el('div', 'ew-pause__body', sheet);
  const settings = el('div', 'ew-pause__settings', body);
  textEl('h3', 'ew-pause__label', t('画质'), settings);
  const quality = createChoice(settings, 'ew-seg', Object.keys(QUALITY).map((q) => [q, QUALITY_NAMES[q]]), actions.setQuality);
  quality(DEFAULT_QUALITY);
  textEl('h3', 'ew-pause__label', t('音量'), settings);
  for (const kind of Object.keys(DEFAULT_VOLUMES)) {
    createSlider(settings, VOLUME_NAMES[kind], DEFAULT_VOLUMES[kind], (v) => actions.setVolume(kind, v));
  }

  const help = el('div', 'ew-pause__controls', body);
  textEl('h3', 'ew-pause__label', t('操作'), help);
  createControls(help);

  const foot = el('footer', 'ew-sheet__foot', sheet);
  const restartBtn = createConfirmButton(foot, {
    className: 'ew-btn--danger',
    glyphName: 'rift',
    label: t('重新开始'),
    confirmLabel: t('放弃本局？再点一次'),
    onConfirm: restart,
  });
  const resume = button('ew-btn ew-btn--primary ew-btn--big', glyph('flame', 'ew-btn__glyph'), actions.resume, foot);
  textEl('span', 'ew-btn__label', t('继续'), resume);
  keyChip(KEYS.escape[0], resume);

  return {
    root,
    show({ hero, difficulty }) {
      restartBtn.disarm();
      note.textContent = runNote(hero, difficulty);
    },
  };
}
