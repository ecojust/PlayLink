// The title screen: the key art, the 长夜薪火 logo, and a parchment sheet to pick a difficulty. Its
// button unfolds a second sheet beside it to pick a hero and start; the controls unfold in the same
// spot instead, so the art stays in view. A switch in the corner picks the page's language.
import { DIFFICULTIES, FACTIONS, PLAYER_HEROES } from '../../config/content.js';
import { el, textEl, button } from '../dom.js';
import { KEYART_URL, artImg, portraitUrl } from '../art.js';
import { glyph } from '../glyphs.js';
import { difficultyLine, heroLine, joinParts, nativeLine } from '../format.js';
import { createChoice } from '../parts.js';
import { createControls } from './controls.js';
import { LANG_NAMES, lang, t } from '../../i18n/index.js';

// The inside of one difficulty button: an ink check box, the name, its blurb and the numbers.
function difficultyCard(id) {
  const d = DIFFICULTIES[id];
  const card = document.createDocumentFragment();
  el('span', 'ew-diff__box', card).append(glyph('check', 'ew-diff__check'));
  const text = el('span', 'ew-diff__text', card);
  textEl('b', 'ew-diff__name', d.name, text);
  textEl('span', 'ew-diff__desc', d.desc, text);
  textEl('span', 'ew-diff__line', difficultyLine(id), text);
  return card;
}

// The inside of one hero card: the portrait, name and role, the numbers, the native weapons, the blurb
// and the two factions it can take at level 2.
function heroCard(id) {
  const h = PLAYER_HEROES[id];
  const card = document.createDocumentFragment();
  el('span', 'ew-pick__frame', card).append(artImg(portraitUrl(id), 'ew-pick__portrait'));
  const head = el('span', 'ew-pick__head', card);
  textEl('b', 'ew-pick__name', h.name, head);
  textEl('span', 'ew-pick__role', h.role, head);
  textEl('span', 'ew-pick__line', heroLine(id), card);
  textEl('span', 'ew-pick__line', nativeLine(id), card);
  textEl('span', 'ew-pick__desc', h.desc, card);
  const factions = el('span', 'ew-pick__factions', card);
  for (const f of h.factions) textEl('span', 'ew-pick__faction', joinParts([FACTIONS[f].name, FACTIONS[f].role]), factions);
  return card;
}

// One button per language, each in its own name; choosing another reloads the page with ?lang= set and
// the rest of the query kept (i18n/index.js reads the language once, at load).
function createLangSwitch(parent) {
  const nav = el('nav', 'ew-lang', parent);
  nav.setAttribute('aria-label', t('语言'));
  for (const [id, name] of Object.entries(LANG_NAMES)) {
    const current = id === lang();
    const opt = button(`ew-lang__opt${current ? ' is-on' : ''}`, name, () => {
      if (current) return;
      const url = new URL(location.href);
      url.searchParams.set('lang', id);
      location.assign(url);
    }, nav);
    opt.lang = id === 'zh' ? 'zh-CN' : id;
    if (current) opt.setAttribute('aria-current', 'true');
  }
}

// ctx.start(difficulty, hero) begins a run.
export function createTitleScreen(parent, { start }) {
  const root = el('section', 'ew-screen ew-screen--title', parent);
  const art = el('div', 'ew-title__art', root);
  art.append(artImg(KEYART_URL, 'ew-title__img'));

  createLangSwitch(root);

  const logo = el('header', 'ew-logo', root);
  textEl('h1', 'ew-logo__name', t('长夜薪火'), logo);
  // The Latin name under the Chinese one; in English the name above already is it.
  if (lang() === 'zh') textEl('p', 'ew-logo__latin', 'EMBERWAKE', logo);
  textEl('p', 'ew-logo__tagline', t('守住林间最后一堆篝火，直到长夜尽头。'), logo);

  const menu = el('div', 'ew-sheet ew-title__menu', root);
  textEl('h2', 'ew-sheet__title', t('选择难度'), menu);
  let chosen = null;
  const pick = createChoice(menu, 'ew-diffs', Object.keys(DIFFICULTIES).map((id) => [id, difficultyCard(id)]), (id) => {
    chosen = id;
  });

  const nextBtn = button('ew-btn ew-btn--primary ew-btn--big', glyph('hero', 'ew-btn__glyph'), () => unfold(heroes), menu);
  textEl('span', 'ew-btn__label', t('选择英雄'), nextBtn);

  const heroes = el('div', 'ew-sheet ew-title__side ew-title__heroes', root);
  textEl('h2', 'ew-sheet__title', t('选择英雄'), heroes);
  let hero = null;
  const pickHero = createChoice(heroes, 'ew-picks', Object.keys(PLAYER_HEROES).map((id) => [id, heroCard(id)]), (id) => {
    hero = id;
  });
  const startBtn = button('ew-btn ew-btn--primary ew-btn--big', glyph('flame', 'ew-btn__glyph'), () => start(chosen, hero), heroes);
  textEl('span', 'ew-btn__label', t('开始'), startBtn);

  const controls = el('div', 'ew-sheet ew-title__side', root);
  textEl('h2', 'ew-sheet__title', t('操作说明'), controls);
  createControls(controls);

  // At most one side sheet is open: the hero pick or the controls. An open sheet rises over the
  // tagline, which fades out while it is up.
  function unfold(sheet) {
    root.classList.toggle('is-unfolded', sheet !== null);
    heroes.hidden = sheet !== heroes;
    controls.hidden = sheet !== controls;
    helpLabel.textContent = controls.hidden ? t('操作说明') : t('收起说明');
  }

  const help = button('ew-btn ew-title__help', glyph('flag', 'ew-btn__glyph'), () => unfold(controls.hidden ? controls : null), menu);
  const helpLabel = textEl('span', 'ew-btn__label', t('操作说明'), help);
  unfold(null);
  textEl('p', 'ew-title__touch', t('长夜薪火需要键盘与鼠标，暂不支持触屏操作。'), menu);

  return {
    root,
    show({ difficulty, hero: picked }) {
      chosen = difficulty;
      pick(difficulty);
      hero = picked;
      pickHero(picked);
      unfold(null);
    },
  };
}
