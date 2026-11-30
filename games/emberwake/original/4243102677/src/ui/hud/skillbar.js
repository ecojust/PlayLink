// The faction's three actives beside the quick bar, on R V X: each slot shows its skill's mark, the
// cooldown as a dark sweep with the seconds left, and glows while its buff lasts. Before a faction is
// chosen, or before a skill has its first rank, the slot is locked. A click casts toward the mouse,
// like the key; the host aims it.
import { PLAYER_SKILLS } from '../../config/content.js';
import { KEYS } from '../../game/keys.js';
import { el, textEl, button, watch, watchClass, watchStyle, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { textCard } from '../card.js';
import { t } from '../../i18n/index.js';

export const SKILL_GLYPHS = {
  flame_whirl: 'rift', firestorm: 'flame', immolate: 'torch',
  shield_bash: 'shield', war_cry: 'flag', bulwark: 'lock',
  shadow_strike: 'sword', ember_step: 'moon', blade_dance: 'arms',
  leap_slam: 'hammer', whirlwind: 'rift', blood_rage: 'heart',
  piercing_shot: 'arrow', blast_trap: 'sun', rapid_volley: 'volley',
  ice_lance: 'shard', frost_nova: 'snowflake', ice_barrier: 'shield',
};

function createSkillSlot(parent, slot, { tip, onCast }) {
  const key = KEYS.skills[slot];
  const root = button('ew-slot ew-slot--bar ew-skill', el('span', 'ew-skill__mark'), () => onCast(slot), parent);
  const mark = root.firstChild;
  textEl('kbd', 'ew-key ew-slot__key', key, root);
  const setSweep = watchStyle(el('span', 'ew-skill__sweep', root), '--cd');
  const setTime = watchText(el('span', 'ew-skill__time', root));
  const setLocked = watchClass(root, 'is-locked');
  const setActive = watchClass(root, 'is-active');
  const setCooling = watchClass(root, 'is-cooling');
  const setSkill = watch((id) => {
    mark.replaceChildren(glyph(id ? SKILL_GLYPHS[id] : 'lock', 'ew-skill__glyph'));
    root.dataset.faction = id ? PLAYER_SKILLS[id].faction : '';
  });
  let last = null;
  tip.set(root, () => {
    if (last.id === null) return textCard(t('派系技能'), [t('选择派系后解锁')], [t('快捷键 {key}', { key })]);
    const def = PLAYER_SKILLS[last.id];
    const line = last.rank > 0 ? def.desc(last.rank) : t('尚未习得：在修行中投入技能点');
    return textCard(last.rank > 0 ? t('{name} · {rank} 级', { name: def.name, rank: last.rank }) : def.name, [line],
      [t('冷却 {s} 秒', { s: Math.round(last.cooldownFull * 10) / 10 }), t('快捷键 {key}', { key })]);
  });

  return (s) => {
    last = s;
    setSkill(s.id);
    const ready = s.id !== null && s.rank > 0;
    setLocked(!ready);
    setCooling(ready && s.cooldown > 0);
    setSweep(ready ? String(1 - s.ready) : '0');
    setTime(ready && s.cooldown > 0 ? String(Math.ceil(s.cooldown)) : '');
    setActive(s.active > 0);
  };
}

export function createSkillbar(parent, { tip, onCast }) {
  const root = el('div', 'ew-skillbar', parent);
  const slots = [0, 1, 2].map((slot) => createSkillSlot(root, slot, { tip, onCast }));
  return {
    update(state) {
      state.progress.slots.forEach((s, k) => slots[k](s));
    },
  };
}
