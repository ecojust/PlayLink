// Shared by desktop and Android. Preferences affect only gamepad analog axes.
const key = 'playlink.stick-sensitivity.v1';
let memory;
const valid = value => typeof value === 'number' && Number.isFinite(value) ? Math.max(.25, Math.min(2, value)) : 1;
export function readSensitivity() {
  if (!memory) {
    try { memory = JSON.parse(localStorage.getItem(key) || '{}'); } catch { memory = {}; }
  }
  return {move: valid(memory?.move), aim: valid(memory?.aim)};
}
export function sensitivityURL(value) {
  const url = new URL(value, location.href), settings = readSensitivity();
  for (const [name, value] of [['playlinkMoveSensitivity', settings.move], ['playlinkAimSensitivity', settings.aim]]) {
    if (value === 1) url.searchParams.delete(name);
    else url.searchParams.set(name, String(value));
  }
  return url.href;
}
export function mountSensitivity(container, t = text => text, options = {}) {
  const panel = document.createElement('section');
  panel.className = 'stick-settings-panel';
  const title = document.createElement('h3'); title.className = 'stick-settings-title'; title.textContent = t('手柄摇杆灵敏度');
  const help = document.createElement('p'); help.className = 'stick-settings-help';
  help.textContent = t('低值便于精细操作，满幅仍保持最大速度。仅影响摇杆，下次进入游戏生效。');
  panel.append(title, help);
  const settings = readSensitivity();
  const inputs = [];
  const status = document.createElement('p'); status.className = 'stick-settings-status'; status.setAttribute('role', 'status');
  for (const [name, text] of [['move', '左摇杆（移动）'], ['aim', '右摇杆（瞄准）']]) {
    const label = document.createElement('label'), caption = document.createElement('span');
    label.className = 'stick-setting'; caption.className = 'stick-setting-caption'; caption.textContent = t(text);
    const input = document.createElement('input');
    input.type = 'range'; input.min = '.25'; input.max = '2'; input.step = '.05'; input.value = String(settings[name]);
    input.setAttribute('aria-label', t(text)); input.dataset.stick = name;
    const output = document.createElement('output');
    const update = () => {
      output.textContent = `${Math.round(Number(input.value) * 100)}%`;
      input.setAttribute('aria-valuetext', output.textContent);
      input.style.setProperty('--stick-progress', `${(Number(input.value) - .25) / 1.75 * 100}%`);
      status.textContent = '';
    };
    input.addEventListener('input', update); update();
    const scale = document.createElement('span'); scale.className = 'stick-setting-scale'; scale.setAttribute('aria-hidden', 'true');
    for (const value of ['25%', '200%']) { const tick = document.createElement('span'); tick.textContent = value; scale.append(tick); }
    label.append(caption, output, input, scale); panel.append(label); inputs.push(input);
  }
  const restore = settings => inputs.forEach(input => {
    input.value = String(settings[input.dataset.stick]); input.dispatchEvent(new Event('input'));
  });
  const cancel = () => { restore(readSensitivity()); options.onCancel?.(); };
  const actions = document.createElement('div'); actions.className = 'stick-settings-actions';
  function button(text, action, className) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = t(text);
    if (className) button.className = className;
    button.onclick = action; actions.append(button); return button;
  }
  button('恢复默认', () => restore({move:1, aim:1}), 'stick-settings-reset');
  button('保存', () => {
    memory = {move:Number(inputs[0].value), aim:Number(inputs[1].value)};
    try { localStorage.setItem(key, JSON.stringify(memory)); }
    catch { status.textContent = t('已临时应用；无法保存到本机，重启后需重新设置。'); return; }
    status.textContent = t('已保存到本机，下次进入游戏生效。');
    options.onSave?.();
  }, 'stick-settings-save');
  button('取消', cancel);
  const hints = document.createElement('div'); hints.className = 'stick-settings-hints';
  const hint = document.createElement('p'); hint.textContent = t('手柄：上下选择，左右调整，A 确认，B 取消。');
  const exitHint = document.createElement('p'); exitHint.textContent = t('游戏中按住 BACK + START 返回游戏库。');
  hints.append(hint, exitHint); panel.append(actions, status, hints); container.append(panel);
  let frame, destroyed = false, previous = {}, nextRepeat = 0;
  const controls = [...inputs, ...actions.querySelectorAll('button')];
  function readButtons() {
    let pads = [];
    try { pads = Array.from(navigator.getGamepads?.() || []).filter(pad => pad?.connected && pad.mapping === 'standard'); } catch { /* Retry next frame. */ }
    const current = {};
    const down = (pad, index) => pad.buttons[index]?.pressed || pad.buttons[index]?.value > .5;
    for (const pad of pads) {
      current.up ||= down(pad, 12) || pad.axes[1] < -.6;
      current.down ||= down(pad, 13) || pad.axes[1] > .6;
      current.left ||= down(pad, 14) || pad.axes[0] < -.6;
      current.right ||= down(pad, 15) || pad.axes[0] > .6;
      current.ok ||= down(pad, 0); current.back ||= down(pad, 1);
    }
    return current;
  }
  function poll(time) {
    if (destroyed) return;
    const current = readButtons();
    const index = controls.indexOf(document.activeElement);
    // Testing or mapping a controller must never move a slider in the background.
    if (index < 0 || document.hidden || !document.hasFocus() || options.isActive?.() === false) {
      previous = current; nextRepeat = time + 220; frame = requestAnimationFrame(poll); return;
    }
    const repeat = name => current[name] && (!previous[name] || time >= nextRepeat);
    if (current.back && !previous.back) cancel();
    else if (repeat('up') || repeat('down')) {
      controls[(index + (current.down ? 1 : -1) + controls.length) % controls.length].focus(); nextRepeat = time + 220;
    } else if ((repeat('left') || repeat('right')) && inputs.includes(document.activeElement)) {
      const input = document.activeElement; current.right ? input.stepUp() : input.stepDown(); input.dispatchEvent(new Event('input')); nextRepeat = time + 120;
    } else if (current.ok && !previous.ok && actions.contains(document.activeElement)) document.activeElement.click();
    previous = current;
    if (!destroyed) frame = requestAnimationFrame(poll);
  }
  previous = readButtons(); frame = requestAnimationFrame(poll);
  return {destroy() { destroyed = true; cancelAnimationFrame(frame); panel.remove(); }};
}

export function openSensitivity(t = text => text) {
  if (document.querySelector('#stick-settings')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'stick-settings';
  dialog.setAttribute('aria-labelledby', 'stick-settings-title');
  const settings = mountSensitivity(dialog, t, {
    onSave:() => dialog.close(), onCancel:() => dialog.close(), isActive:() => dialog.open
  });
  dialog.querySelector('.stick-settings-title').id = 'stick-settings-title';
  dialog.addEventListener('close', () => { settings.destroy(); dialog.remove(); }, {once:true});
  document.body.append(dialog); dialog.showModal(); dialog.querySelector('input').focus();
}

// Host shortcut works even when the game iframe owns focus or is still loading.
export function sensitivityShortcut(canOpen, t, game, onOpen) {
  let held = true, exitBlocked = true, exitSince;
  function poll(time) {
    const inGame = game?.playing() === true;
    if (document.hidden || !document.hasFocus() || (!canOpen() && !inGame) || (!inGame && document.querySelector('dialog[open]'))) {
      held = true; exitBlocked = true; exitSince = undefined; requestAnimationFrame(poll); return;
    }
    let pads = [];
    try { pads = Array.from(navigator.getGamepads?.() || []).filter(pad => pad?.connected && pad.mapping === 'standard'); } catch { /* Retry transient failures. */ }
    const down = (pad, index) => pad.buttons[index]?.pressed || pad.buttons[index]?.value > .5;
    const start = pads.some(pad => down(pad, 9));
    const exit = pads.some(pad => down(pad, 8) && down(pad, 9));
    if (!exit) { exitBlocked = false; exitSince = undefined; }
    if (inGame && exit && !exitBlocked) {
      exitSince ??= time;
      if (time - exitSince >= 600) { exitBlocked = true; game.exit(); }
    }
    if (!inGame && canOpen() && start && !held) { if (onOpen) onOpen(); else openSensitivity(t); }
    held = start; requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}
