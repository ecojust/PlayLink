// The controls reference on the title and pause screens: each key and what it does, laid out
// in two columns. The keys are the ones the game binds (game/keys.js), and the build digits and the
// buildings laid by dragging come from the config, as the build menu shows them.
import { BUILDINGS, CONSUMABLES } from '../../config/content.js';
import { KEYS } from '../../game/keys.js';
import { el, textEl } from '../dom.js';
import { keyChip } from '../parts.js';
import { CALL_NIGHT } from '../format.js';
import { t } from '../../i18n/index.js';

const digits = Object.values(BUILDINGS).map((b) => Number(b.hotkey));
const BUILD_DIGITS = `${Math.min(...digits)}–${Math.max(...digits)}`;
const LINE_NAMES = Object.values(BUILDINGS).filter((b) => b.line).map((b) => b.name).join(t('、'));
const { salve, torch } = CONSUMABLES;
const [esc] = KEYS.escape;

// [keys, what they do], one row each.
export const CONTROLS = [
  [[KEYS.forward[0], KEYS.left[0], KEYS.back[0], KEYS.right[0]], t('移动（方向键亦可）')],
  [[t('鼠标')], t('瞄准')],
  [[t('左键')], t('攻击 · 采集 · 添柴，可按住')],
  [[t('左键')], t('点击建筑打开面板，按住修理')],
  [[t('右键')], t('卸下装备 · 分解物品')],
  [KEYS.autoAct, t('按住：自动采集与互动')],
  [[...KEYS.turnLeft, ...KEYS.turnRight], t('旋转视角')],
  [[t('滚轮')], t('缩放视角')],
  [[esc], t('关闭面板 · 暂停')],
  [[...KEYS.build, BUILD_DIGITS], t('建造')],
  [[t('按住拖动')], t('连续放置{names}', { names: LINE_NAMES })],
  [[t('右键'), esc], t('取消建造')],
  [KEYS.craft, t('制作')],
  [KEYS.bag, t('行囊')],
  [KEYS.merchant, t('走近行商时交易')],
  [KEYS.eat, t('进食')],
  [KEYS.salve, t('使用{name}', salve)],
  [KEYS.torch, t('点燃{name}', torch)],
  [KEYS.guard, t('英雄守卫鼠标处')],
  [KEYS.chat, t('与英雄对话 · 下达命令')],
  [KEYS.callNight, CALL_NIGHT],
  // ---- Player progression ----
  [KEYS.cultivate, t('修行')],
  [KEYS.skills, t('施放派系技能（朝鼠标）')],
];

export function createControls(parent) {
  const root = el('dl', 'ew-ctrl', parent);
  root.style.setProperty('--rows', Math.ceil(CONTROLS.length / 2));
  for (const [keys, action] of CONTROLS) {
    const row = el('div', 'ew-ctrl__row', root);
    const dt = el('dt', 'ew-ctrl__keys', row);
    for (const key of keys) keyChip(key, dt);
    textEl('dd', 'ew-ctrl__do', action, row);
  }
  return root;
}
