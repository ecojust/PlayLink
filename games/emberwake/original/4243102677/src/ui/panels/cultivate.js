// The 修行 panel (K): the player's level and experience in the header; on the left the four
// attributes with what a point gives and a + while points wait, over a line on what a level brings
// and the cast keys; on the right the faction. Before a faction is chosen it offers the hero's two as cards
// (from level 2, asking twice, since the choice holds); after, it lists the faction's three actives
// (a line each) and two passives (sharing one) with their rank pips, this rank's line, the next
// rank's line and a + while a skill point waits and the skill's level has come.
import { ATTRIBUTES, PLAYER_SKILLS, FACTIONS } from '../../config/content.js';
import { PROGRESSION } from '../../config/balance.js';
import { KEYS } from '../../game/keys.js';
import { factionSkills } from '../../logic/progression.js';
import { el, textEl, button, watch, watchClass, watchHidden, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { createConfirmButton, createMeter, keyChip } from '../parts.js';
import { levelXp } from '../format.js';
import { SKILL_GLYPHS } from '../hud/skillbar.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

export const FACTION_GLYPHS = {
  skyfire: 'flame', bedrock: 'shield', nightblade: 'moon', wrath: 'skull', windhunt: 'arrow', frost: 'snowflake',
};

// + buttons stay clickable when they cannot act: the game answers with its reason.
function plusButton(parent, onClick) {
  const btn = button('ew-btn ew-cult__plus', '+', onClick, parent);
  return watchClass(btn, 'is-off');
}

function createAttributeRow(parent, id, actions) {
  const def = ATTRIBUTES[id];
  const row = el('div', `ew-attr ew-attr--${id}`, parent);
  textEl('b', 'ew-attr__name', def.name, row);
  const setValue = watchText(textEl('span', 'ew-attr__value', '', row));
  textEl('p', 'ew-attr__desc', def.desc, row);
  const setOff = plusButton(row, () => actions.spendAttribute(id));
  return (pr) => {
    setValue(String(pr.attributes[id]));
    setOff(pr.points === 0);
  };
}

function skillTag(def, parent) {
  if (def.slot === null) return textEl('span', 'ew-cult__tag', t('被动'), parent);
  return keyChip(KEYS.skills[def.slot], parent);
}

function createFactionCard(parent, id, actions) {
  const def = FACTIONS[id];
  const root = el('article', `ew-faction ew-faction--${id}`, parent);
  const head = el('header', 'ew-faction__head', root);
  head.append(glyph(FACTION_GLYPHS[id], 'ew-faction__glyph'));
  textEl('h3', 'ew-faction__name', def.name, head);
  textEl('span', 'ew-faction__role', def.role, head);
  textEl('p', 'ew-faction__desc', def.desc, root);
  const list = el('ul', 'ew-faction__skills', root);
  for (const skill of factionSkills(id)) {
    const li = el('li', '', list);
    skillTag(PLAYER_SKILLS[skill], li);
    textEl('span', '', PLAYER_SKILLS[skill].name, li);
  }
  const pick = createConfirmButton(root, {
    className: 'ew-btn--primary ew-faction__pick', glyphName: FACTION_GLYPHS[id],
    label: t('选择'), confirmLabel: t('确认选择'), onConfirm: () => actions.chooseFaction(id),
  });
  const setOff = watchClass(pick.root, 'is-off');
  const setHidden = watchHidden(root);
  // Every faction has a card; only the hero's own two show.
  return (pr) => {
    setHidden(!pr.factions.includes(id));
    setOff(!pr.canChooseFaction);
  };
}

function createSkillRow(parent, s, actions) {
  const def = PLAYER_SKILLS[s.id];
  const row = el('div', `ew-skillrow ew-skillrow--${def.slot === null ? 'passive' : 'active'}`, parent);
  const mark = el('span', 'ew-skillrow__mark', row);
  mark.append(glyph(SKILL_GLYPHS[s.id] ?? FACTION_GLYPHS[def.faction], 'ew-skillrow__glyph'));
  const head = el('div', 'ew-skillrow__head', row);
  skillTag(def, head);
  textEl('b', 'ew-skillrow__name', def.name, head);
  const pips = el('span', 'ew-pips', head);
  const pipNodes = Array.from({ length: s.maxRank }, () => el('i', 'ew-pip', pips));
  const setLock = watchText(textEl('span', 'ew-skillrow__lock', '', head));
  const setDesc = watchText(textEl('p', 'ew-skillrow__desc', '', row));
  const next = textEl('p', 'ew-skillrow__next', '', row);
  const setNext = watchText(next);
  const setNextHidden = watchHidden(next);
  const setOff = plusButton(row, () => actions.rankSkill(s.id));
  const setLocked = watchClass(row, 'is-locked');
  const setRank = watch((rank) => {
    pipNodes.forEach((pip, k) => pip.classList.toggle('is-on', k < rank));
    // An unlearned skill reads as its first rank would; a learned one shows its rank and the next.
    setDesc(def.desc(Math.max(1, rank)));
    const more = rank > 0 && rank < s.maxRank;
    setNextHidden(!more);
    if (more) setNext(t('下一级：{desc}', { desc: def.desc(rank + 1) }));
  });
  return (skill, pr) => {
    setRank(skill.rank);
    const locked = pr.level < skill.unlockLevel;
    setLocked(locked);
    setLock(locked ? t('{level} 级解锁', { level: skill.unlockLevel }) : '');
    setOff(!skill.canRank);
  };
}

export function createCultivatePanel(parent, { actions, close }) {
  const frame = createFrame(parent, { name: 'cultivate', title: t('修行'), glyphName: 'flame', hotkey: KEYS.cultivate[0], onClose: close });
  const setNote = watchText(frame.note);
  const setXp = createMeter(el('div', 'ew-cult__xp', frame.tools), 'ew-meter--xp');

  const cols = el('div', 'ew-cult', frame.body);
  const attrs = el('section', 'ew-cult__col ew-cult__col--attrs', cols);
  const attrHead = el('header', 'ew-cult__head', attrs);
  textEl('h3', 'ew-cult__h', t('属性'), attrHead);
  const setAttrPoints = watchText(textEl('span', 'ew-cult__points', '', attrHead));
  const attrRows = Object.keys(ATTRIBUTES).map((id) => createAttributeRow(attrs, id, actions));

  const side = el('section', 'ew-cult__col ew-cult__col--faction', cols);
  const sideHead = el('header', 'ew-cult__head', side);
  const setSideTitle = watchText(textEl('h3', 'ew-cult__h', '', sideHead));
  const setSkillPoints = watchText(textEl('span', 'ew-cult__points', '', sideHead));
  const setSideNote = watchText(textEl('p', 'ew-cult__note', '', side));
  const picker = el('div', 'ew-factions', side);
  const cards = Object.keys(FACTIONS).map((id) => createFactionCard(picker, id, actions));
  const skillBox = el('div', 'ew-skillrows', side);
  let skillRows = [];

  // The right column changes shape once, when the faction is chosen (or given back).
  const setFaction = watch((faction) => {
    picker.hidden = faction !== null;
    skillBox.hidden = faction === null;
    skillBox.replaceChildren();
    skillRows = [];
    setSideTitle(faction === null ? t('派系') : t('派系 · {name}', FACTIONS[faction]));
  });

  // Right under the attributes, so it stays in view when the skill column scrolls.
  const help = el('p', 'ew-cult__help', attrs);
  help.append(
    t('每升一级获得 {attr} 属性点、{skill} 技能点，并恢复全部生命。', { attr: PROGRESSION.attributePoints, skill: PROGRESSION.skillPoints }),
    t('按 '), keyChip(KEYS.skills[0]), keyChip(KEYS.skills[1]), keyChip(KEYS.skills[2]), t(' 朝鼠标施放技能。'),
  );

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      frame.takeFresh();
      const pr = state.progress;
      setNote(t('{level} 级', { level: pr.level }));
      const xp = levelXp(pr);
      setXp(xp.value, xp.max, xp.text);
      setAttrPoints(t('{n} 属性点', { n: pr.points }));
      for (const update of attrRows) update(pr);
      setFaction(pr.faction);
      setSkillPoints(pr.faction === null ? '' : t('{n} 技能点', { n: pr.skillPoints }));
      if (pr.faction === null) {
        setSideNote(pr.canChooseFaction
          ? t('选择一个派系，习得它的三个主动技能与两个被动。')
          : t('{level} 级时可选择派系。', { level: PROGRESSION.factionLevel }));
        for (const update of cards) update(pr);
        return;
      }
      setSideNote('');
      if (skillRows.length === 0) skillRows = pr.skills.map((s) => createSkillRow(skillBox, s, actions));
      pr.skills.forEach((s, k) => skillRows[k](s, pr));
    },
  };
}
