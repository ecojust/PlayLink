// The temple (圣堂), opened by clicking it: its durability and repair in the header, then one card
// per hero with portrait, role, skill and passive. A hero not yet in the field offers summon or
// revive with its cost and, when the game would refuse, why; a hero in the field shows its
// level, health, experience and skill charge.
import { HEROES } from '../../config/content.js';
import { HERO_LEVELS } from '../../config/balance.js';
import { el, textEl, button, watch, watchClass, watchText } from '../dom.js';
import { artImg, portraitUrl } from '../art.js';
import { glyph } from '../glyphs.js';
import { createCost } from '../cost.js';
import { HERO_SLOTS, activeHeroCount, heroOffer, percent } from '../format.js';
import { createDurability, createMeter, keyChip } from '../parts.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

const HERO_IDS = Object.keys(HEROES);
const OFFER_LABEL = { summon: t('召唤'), revive: t('复活') };

function skillLine(parent, kind, { name, desc }) {
  const row = el('div', 'ew-hero__skill', parent);
  textEl('span', 'ew-hero__kind', kind, row);
  textEl('b', 'ew-hero__skillname', name, row);
  textEl('p', 'ew-hero__skilldesc', desc, row);
}

// Experience inside the current level: the bar restarts at every level-up.
function xpText(hero) {
  if (hero.xpNext === null) return { value: 1, max: 1, text: t('已满级') };
  const floor = HERO_LEVELS.xp[hero.level - 1];
  return { value: hero.xp - floor, max: hero.xpNext - floor, text: t('经验 {xp} / {next}', { xp: hero.xp, next: hero.xpNext }) };
}

function createHeroCard(parent, id, { tip, actions }) {
  const def = HEROES[id];
  const root = el('article', `ew-hero ew-hero--${id}`, parent);

  const art = el('div', 'ew-hero__art', root);
  art.append(artImg(portraitUrl(id), 'ew-hero__img'));
  textEl('span', 'ew-hero__role', def.role, art);
  const setLevel = watchText(el('span', 'ew-hero__level', art));
  const setFallen = watchClass(root, 'is-fallen');
  textEl('span', 'ew-hero__stamp', t('已陨落'), art);

  const head = el('header', 'ew-hero__head', root);
  textEl('h3', 'ew-hero__name', def.name, head);
  textEl('span', 'ew-hero__title', def.title, head);
  textEl('p', 'ew-hero__desc', def.desc, root);
  const skills = el('div', 'ew-hero__skills', root);
  skillLine(skills, t('技能'), def.skill);
  skillLine(skills, t('被动'), def.passive);

  const foot = el('footer', 'ew-hero__foot', root);
  const field = el('div', 'ew-hero__field', foot);
  const setHp = createMeter(field, 'ew-meter--hp');
  const setXp = createMeter(field, 'ew-meter--xp');
  const setSkill = createMeter(field, 'ew-meter--skill');

  let mode = 'summon';
  const offer = el('div', 'ew-hero__offer', foot);
  const cost = createCost(offer, tip);
  const btn = button('ew-btn ew-btn--primary ew-hero__btn', glyph('hero', 'ew-btn__glyph'),
    () => (mode === 'revive' ? actions.reviveHero(id) : actions.summonHero(id)), offer);
  const setLabel = watchText(textEl('span', 'ew-btn__label', '', btn));
  const setNote = watchText(el('p', 'ew-hero__note', foot));
  const setOff = watchClass(btn, 'is-off');

  const setMode = watch((next) => {
    mode = next;
    root.dataset.mode = next;
    const inField = next === 'active';
    field.hidden = !inField;
    offer.hidden = inField;
    if (!inField) setLabel(OFFER_LABEL[next]);
  });

  return (state) => {
    const o = heroOffer(id, state);
    setMode(o.mode);
    setFallen(o.mode === 'revive');
    setLevel(o.hero ? t('{level} 级', o.hero) : '');
    setNote(o.note);
    if (o.mode === 'active') {
      const h = o.hero;
      setHp(h.hp, h.maxHp);
      const xp = xpText(h);
      setXp(xp.value, xp.max, xp.text);
      setSkill(h.skillReady, 1, h.skillReady >= 1 ? t('{name} · 就绪', def.skill) : def.skill.name);
    } else {
      cost.update(o.cost, state);
      setOff(o.note !== '');
    }
  };
}

export function createTemplePanel(parent, { tip, actions, close }) {
  const frame = createFrame(parent, { name: 'temple', title: t('圣堂'), glyphName: 'temple', onClose: close });
  const setCount = watchText(frame.note);

  let entityId = null; // the temple, refreshed from state.selection every frame
  const setDurability = createDurability(frame.tools, { tip, onRepair: () => actions.repairBuilding(entityId) });

  const cards = el('div', 'ew-heroes', frame.body);
  const heroCards = HERO_IDS.map((id) => createHeroCard(cards, id, { tip, actions }));
  const help = el('p', 'ew-temple__help', frame.body);
  help.append(
    t('英雄会守卫薪火，按 '), keyChip('G'), t(' 把守卫点设在鼠标处。'),
    t('陨落的英雄可在白天复活，代价为召唤的 {share}。', { share: percent(HERO_LEVELS.reviveCostMult) }),
  );

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      frame.takeFresh();
      const sel = state.selection;
      entityId = sel.entityId;
      setDurability(sel, state);
      setCount(t('英雄 {n} / {max}', { n: activeHeroCount(state.heroes), max: HERO_SLOTS }));
      for (const update of heroCards) update(state);
    },
  };
}
