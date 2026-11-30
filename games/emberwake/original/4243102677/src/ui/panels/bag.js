// The bag (I / Tab): the equipped weapon, armor and trinket beside the 12-slot backpack, and the
// player's resulting combat stats. Left-click a backpack item to equip it, right-click to
// salvage it into nightshards; a legendary asks for a second right-click within CONFIRM_SECONDS.
// Left-click an equipped item to take it off.
import { LEGENDARY } from '../../config/content.js';
import { PLAYER } from '../../config/balance.js';
import { KEYS } from '../../game/keys.js';
import { el, textEl, watch, watchText } from '../dom.js';
import { createGearSlot, createItemSlot } from '../item.js';
import { CONFIRM_SECONDS, keyChip } from '../parts.js';
import { itemCard, textCard } from '../card.js';
import { EQUIP_SLOTS, SLOT_NAMES, joinParts, percent, salvageShards, setBonusLine } from '../format.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

// A stat the sim already keeps in percent, with its sign: "+8%".
const signedPercent = (v) => `${v > 0 ? '+' : ''}${v}%`;

// "伤害 17 · 攻速 1.3/秒 · 护甲 20（减伤 20%）…"; optional stats appear once they are non-zero.
function statLine(s) {
  const parts = [
    t('伤害 {v}', { v: s.damage }),
    t('攻速 {v}/秒', { v: s.attackRate }),
    t('护甲 {v}（减伤 {cut}）', { v: s.armor, cut: percent(s.reduction) }),
  ];
  if (s.crit) parts.push(t('暴击 {v}%', { v: s.crit }));
  if (s.moveSpeedPct) parts.push(t('移速 {v}', { v: signedPercent(s.moveSpeedPct) }));
  if (s.lifesteal) parts.push(t('吸血 {v}%', { v: s.lifesteal }));
  if (s.thorns) parts.push(t('反伤 {v}', { v: s.thorns }));
  if (s.regen) parts.push(t('回复 {v}/秒', { v: s.regen }));
  if (s.light) parts.push(t('照明 +{v} 米', { v: s.light }));
  if (s.gatherPct) parts.push(t('采集 +{v}%', { v: s.gatherPct }));
  if (s.hungerPct) parts.push(t('饥饿 -{v}%', { v: s.hungerPct }));
  if (s.fireSavePct) parts.push(t('薪火消耗 -{v}%', { v: s.fireSavePct }));
  return joinParts(parts);
}

export function createBagPanel(parent, { tip, actions, close }) {
  const frame = createFrame(parent, { name: 'bag', title: t('行囊'), glyphName: 'bag', hotkey: KEYS.bag[0], onClose: close });
  const setCount = watchText(frame.note);
  const layout = el('div', 'ew-bag', frame.body);

  let worn = null; // state.equipment, for set pieces' cards
  const gear = el('div', 'ew-bag__gear', layout);
  const gearSlots = EQUIP_SLOTS.map((slot) => {
    const cell = el('div', 'ew-bag__equip', gear);
    const itemSlot = createGearSlot(cell, slot, {
      className: 'ew-slot--bag',
      tip,
      hints: [t('左键 卸下')],
      worn: () => worn,
      onClick: (item) => {
        if (item) actions.unequip(slot);
      },
    });
    textEl('span', 'ew-bag__slotname', SLOT_NAMES[slot], cell);
    return itemSlot;
  });

  let armed = null; // { uid, left, root } while a legendary waits for its confirming right-click
  const grid = el('div', 'ew-bag__grid', layout);
  const bagSlots = [];
  for (let k = 0; k < PLAYER.bagSlots; k++) {
    const slot = createItemSlot(grid, {
      className: 'ew-slot--bag',
      tip,
      tipFor: (item) => {
        if (!item) return textCard(t('空位'), [t('击杀怪物与打开宝箱可以获得装备')]);
        const salvage = armed?.uid === item.uid ? t('再次右键 确认分解') : t('右键 分解 · 夜晶 +{n}', { n: salvageShards(item) });
        return itemCard(item, [t('左键 装备到{slot}栏', { slot: SLOT_NAMES[item.slot] }), salvage], worn);
      },
      onClick: (item) => {
        if (item) actions.equip(item.uid);
      },
      onContext: (item) => {
        if (!item) return;
        if (item.rarity === LEGENDARY && armed?.uid !== item.uid) {
          armed = { uid: item.uid, left: CONFIRM_SECONDS, root: slot.root };
          slot.root.classList.add('is-armed');
          tip.refresh(slot.root);
          return;
        }
        disarm();
        actions.salvage(item.uid);
      },
    });
    bagSlots.push(slot);
  }

  function disarm() {
    if (!armed) return;
    armed.root.classList.remove('is-armed');
    tip.refresh(armed.root);
    armed = null;
  }

  const setStats = watchText(el('p', 'ew-bag__stats', frame.body));
  const setsNode = el('p', 'ew-bag__sets', frame.body);
  const setSets = watch((line) => {
    setsNode.textContent = line;
    setsNode.hidden = line === '';
  });
  const help = el('p', 'ew-bag__help', frame.body);
  help.append(
    keyChip(t('左键')), t(' 装备 / 卸下　'),
    keyChip(t('右键')), t(' 分解为夜晶'),
  );

  return {
    open: () => frame.open(),
    close() {
      disarm();
      frame.close();
    },
    update(state, dt) {
      frame.takeFresh();
      worn = state.equipment;
      EQUIP_SLOTS.forEach((slot, k) => gearSlots[k].set(state.equipment[slot]));
      let used = 0;
      state.bag.forEach((item, k) => {
        bagSlots[k].set(item);
        if (item) used++;
      });
      setCount(`${used} / ${PLAYER.bagSlots}`);
      setStats(statLine(state.player.stats));
      setSets(setBonusLine(state.equipment));
      if (armed) {
        armed.left -= dt;
        if (armed.left <= 0 || !state.bag.some((item) => item?.uid === armed.uid)) disarm();
      }
    },
  };
}
