// The hero chat (Enter, §5.5), docked bottom left so the heroes stay in view: the player speaks to
// the summoned heroes, all of them or one, and they answer through DeepSeek and do what they are
// told. The quick orders need no key. Time stands still while it is open (game.js), and a click on
// the ground moves the mark, the yellow circle an order can send a hero to.
//
// Its text fields keep the keys typed into them (input.js), so Enter and Esc are handled here:
// Enter sends, Enter on an empty line closes (unless an answer is on its way), Esc closes. Closing
// drops the request in flight. The player's own DeepSeek key is asked for below while none is
// saved, and behind the 密钥 toggle after.
import { HEROES } from '../../config/content.js';
import { KEYS } from '../../game/keys.js';
import { QUICK_ORDERS } from '../../chat/orders.js';
import { el, textEl, button, watch, watchHidden, watchText } from '../dom.js';
import { glyph } from '../glyphs.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

const HERO_IDS = Object.keys(HEROES);
const KEY_PAGE = 'https://platform.deepseek.com/api_keys';
const LINE_MAX = 200; // characters one line may have
const HELP = t('选好对象，说话或下令，比如「跟我来」「去标记点守着」。在地上点一下可以挪动标记点。');

const recipientName = (to) => (to === 'all' ? t('全体') : HEROES[to].name);

// One line of the chat log (controller.js): the player's, a hero's, or the game's.
function lineNode({ kind, to, hero, text, tone }) {
  const node = el('p', `ew-chat__line ew-chat__line--${kind}`);
  if (tone) node.classList.add(`is-${tone}`);
  if (kind === 'player') textEl('b', 'ew-chat__who', t('你 → {to}', { to: recipientName(to) }), node);
  if (kind === 'hero') textEl('b', `ew-chat__who ew-hero--${hero}`, HEROES[hero].name, node);
  node.append(text);
  return node;
}

// Why the player cannot talk yet, or ''. heroes: state.heroes.
function hintOf(heroes, hasKey) {
  if (heroes.length === 0) return t('建造圣堂并召唤英雄后才能对话');
  if (!heroes.some((h) => h.state === 'active')) return t('英雄都已陨落，白天可以在圣堂复活');
  if (!hasKey) return t('填写 DeepSeek 密钥后就能和英雄交谈；快捷命令不需要密钥');
  return '';
}

// Enter and Esc in one of the panel's text fields. An input method's own Enter (picking a word) and
// a held key's repeats are left alone.
function onKeys(field, { enter, escape }) {
  field.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229 || e.repeat) return;
    if (e.key === 'Escape') escape();
    else if (e.key === 'Enter') enter();
  });
}

function textField(className, type, label, parent) {
  const field = el('input', `ew-chat__field ${className}`, parent);
  field.type = type;
  field.autocomplete = 'off';
  field.spellcheck = false;
  field.setAttribute('aria-label', label);
  return field;
}

export function createChatPanel(parent, { actions, close }) {
  const frame = createFrame(parent, { name: 'chat', title: t('与英雄对话'), glyphName: 'hero', hotkey: KEYS.chat[0], onClose: close });
  frame.note.textContent = t('时间静止');
  let to = 'all'; // who the player speaks to: 'all' or a hero type
  let busy = false; // an answer is on its way
  let mute = true; // no hero stands to hear
  let keyOpen = false; // the key row shows though a key is saved
  let version = -1; // the chat log version on screen

  // ---- To whom: 全体 and each summoned hero; a fallen one cannot be picked.
  const toRow = el('div', 'ew-chat__to', frame.body);
  toRow.setAttribute('role', 'radiogroup');
  toRow.setAttribute('aria-label', t('说话对象'));
  textEl('span', 'ew-chat__label', t('对'), toRow);
  const chips = new Map(['all', ...HERO_IDS].map((id) => {
    const hue = id === 'all' ? '' : ` ew-hero--${id}`;
    const chip = button(`ew-chat__chip${hue}`, recipientName(id), () => pick(id), toRow);
    chip.setAttribute('role', 'radio');
    const setOff = watch((off) => { chip.disabled = off; });
    return [id, { chip, setHidden: watchHidden(chip), setOff }];
  }));
  function pick(id) {
    to = id;
    for (const [key, { chip }] of chips) {
      chip.classList.toggle('is-on', key === id);
      chip.setAttribute('aria-checked', String(key === id));
    }
  }
  pick('all');

  // ---- The log, the answer on its way, and what stops the player from talking.
  const log = el('div', 'ew-chat__log', frame.body);
  log.setAttribute('role', 'log');
  const lines = el('div', 'ew-chat__lines', log);
  const setHelpHidden = watchHidden(textEl('p', 'ew-chat__help', HELP, log));
  const typing = textEl('p', 'ew-chat__typing', t('英雄正在回应'), log);
  const hint = el('p', 'ew-chat__hint', frame.body);
  const setHint = watchText(hint);
  const setHintHidden = watchHidden(hint);
  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  const setBusy = watch((on) => {
    typing.hidden = !on;
    scrollDown();
  });

  // ---- Quick orders, and the line to say.
  const quick = el('div', 'ew-chat__quick', frame.body);
  const quickButtons = Object.entries(QUICK_ORDERS).map(([id, { label }]) =>
    button('ew-btn ew-chat__order', label, () => actions.chatQuick(id, to), quick));
  const sayRow = el('div', 'ew-chat__say', frame.body);
  const field = textField('ew-chat__field--say', 'text', t('对英雄说的话'), sayRow);
  field.maxLength = LINE_MAX;
  field.placeholder = t('对英雄说……');
  const send = button('ew-btn ew-btn--primary ew-chat__send', t('发送'), say, sayRow);
  const focusField = () => field.focus({ preventScroll: true });
  const setMute = watch((on) => {
    field.readOnly = on;
    for (const b of quickButtons) b.disabled = on;
  });
  const setSendOff = watch((off) => { send.disabled = off; });

  // The typed line goes to the heroes, unless no one can hear it or an answer is on its way.
  function say() {
    const text = field.value.trim();
    if (text === '' || busy || mute) return;
    field.value = '';
    busy = true; // until the next update reads it back
    actions.chatSay(text, to);
  }

  // Enter sends; on an empty line it closes the chat, unless an answer is on its way.
  function enter() {
    if (field.value.trim() !== '') say();
    else if (!busy) close();
  }

  onKeys(field, { enter, escape: close });

  // ---- The DeepSeek key.
  const keyBox = el('div', 'ew-chat__key', frame.body);
  const keyRow = el('div', 'ew-chat__keyrow', keyBox);
  textEl('span', 'ew-chat__keylabel', t('DeepSeek 密钥'), keyRow);
  const keyField = textField('ew-chat__field--key', 'password', t('DeepSeek 密钥'), keyRow);
  keyField.placeholder = 'sk-…';
  button('ew-btn ew-chat__keybtn', t('保存'), saveKey, keyRow);
  const forget = button('ew-btn ew-chat__keybtn', t('忘记'), () => actions.forgetChatKey(), keyRow);
  const note = textEl('p', 'ew-chat__note', t('密钥只保存在这台设备的浏览器里，只会发送给 DeepSeek。'), keyBox);
  const link = textEl('a', 'ew-chat__link', t('去 DeepSeek 平台创建密钥'), note);
  link.href = KEY_PAGE;
  link.target = '_blank';
  link.rel = 'noopener';
  link.addEventListener('mousedown', (e) => e.preventDefault()); // like a button, it takes no focus
  const toggle = button('ew-chat__toggle', glyph('lock', 'ew-chat__toggle-glyph'), () => {
    keyOpen = !keyOpen;
    if (keyOpen) keyField.focus({ preventScroll: true });
    else focusField();
  }, frame.tools);
  toggle.append(t('密钥'));
  const setKeyHidden = watchHidden(keyBox);
  const setSaved = watch((saved) => {
    toggle.hidden = !saved;
    forget.hidden = !saved;
    keyField.placeholder = saved ? t('粘贴新密钥替换') : 'sk-…';
  });

  function saveKey() {
    if (!actions.saveChatKey(keyField.value).ok) return;
    keyField.value = '';
    keyOpen = false;
    focusField();
  }

  onKeys(keyField, { enter: saveKey, escape: close });

  return {
    open: () => frame.open(),
    close: () => frame.close(),
    update(state) {
      const { chat, heroes } = state;
      const fresh = frame.takeFresh();
      if (fresh) {
        keyOpen = false;
        keyField.value = '';
      }
      for (const id of HERO_IDS) {
        const hero = heroes.find((h) => h.type === id);
        const { setHidden, setOff } = chips.get(id);
        setHidden(hero === undefined);
        setOff(hero?.state !== 'active');
      }
      if (to !== 'all' && chips.get(to).chip.disabled) pick('all');

      // A new run brings a new chat whose versions start over, but the panel is closed then.
      if (fresh || chat.version !== version) {
        version = chat.version;
        lines.replaceChildren(...chat.lines.map(lineNode));
        setHelpHidden(chat.lines.length > 0);
        scrollDown();
      }
      busy = chat.busy;
      setBusy(busy);
      mute = !heroes.some((h) => h.state === 'active');
      setMute(mute);
      setSendOff(busy || mute);
      const why = hintOf(heroes, chat.hasKey);
      setHint(why);
      setHintHidden(why === '');
      setSaved(chat.hasKey);
      setKeyHidden(chat.hasKey && !keyOpen);
      // A click on the ground takes the focus away; the next frame gives it back.
      if (fresh || document.activeElement === document.body) focusField();
    },
  };
}
