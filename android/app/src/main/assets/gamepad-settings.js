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
  url.searchParams.set('playlinkMoveSensitivity', String(settings.move));
  url.searchParams.set('playlinkAimSensitivity', String(settings.aim));
  return url.href;
}
export function openSensitivity(t = text => text) {
  if (document.querySelector('#stick-settings')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'stick-settings';
  dialog.setAttribute('aria-labelledby', 'stick-settings-title');
  const title = document.createElement('h2'); title.id = 'stick-settings-title'; title.textContent = t('手柄摇杆灵敏度');
  const help = document.createElement('p'); help.textContent = t('低值便于精细操作，满幅仍保持最大速度。仅影响摇杆，下次进入游戏生效。');
  dialog.append(title, help);
  const settings = readSensitivity();
  const inputs = [];
  for (const [name, text] of [['move', '左摇杆（移动）'], ['aim', '右摇杆（瞄准）']]) {
    const label = document.createElement('label'), caption = document.createElement('span');
    caption.textContent = t(text);
    const input = document.createElement('input');
    input.type = 'range'; input.min = '.25'; input.max = '2'; input.step = '.05'; input.value = String(settings[name]);
    input.setAttribute('aria-label', t(text)); input.dataset.stick = name;
    const output = document.createElement('output');
    const update = () => { output.textContent = `${Math.round(Number(input.value) * 100)}%`; input.setAttribute('aria-valuetext', output.textContent); };
    input.addEventListener('input', update); update();
    label.append(caption, input, output); dialog.append(label); inputs.push(input);
  }
  const status = document.createElement('p'); status.setAttribute('role', 'status');
  const actions = document.createElement('div'); actions.className = 'stick-settings-actions';
  function button(text, action) { const button = document.createElement('button'); button.type = 'button'; button.textContent = t(text); button.onclick = action; actions.append(button); return button; }
  button('恢复默认', () => inputs.forEach(input => { input.value = '1'; input.dispatchEvent(new Event('input')); }));
  button('保存', () => {
    memory = {move: Number(inputs[0].value), aim: Number(inputs[1].value)};
    try { localStorage.setItem(key, JSON.stringify(memory)); dialog.close(); }
    catch { status.textContent = t('已临时应用；无法保存到本机，重启后需重新设置。'); }
  });
  button('取消', () => dialog.close());
  const hint = document.createElement('p'); hint.textContent = t('手柄：上下选择，左右调整，A 确认，B 取消。');
  dialog.append(actions, status, hint); document.body.append(dialog);
  let frame, previous = {}, nextRepeat = 0;
  const controls = [...inputs, ...actions.querySelectorAll('button')];
  function poll(time) {
    if (!dialog.open) return;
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
    if (previous === null) { previous = current; frame = requestAnimationFrame(poll); return; }
    const repeat = name => current[name] && (!previous[name] || time >= nextRepeat);
    const index = Math.max(0, controls.indexOf(document.activeElement));
    if (current.back && !previous.back) dialog.close();
    else if (repeat('up') || repeat('down')) {
      controls[(index + (current.down ? 1 : -1) + controls.length) % controls.length].focus(); nextRepeat = time + 220;
    } else if ((repeat('left') || repeat('right')) && document.activeElement?.matches('input[type=range]')) {
      const input = document.activeElement; current.right ? input.stepUp() : input.stepDown(); input.dispatchEvent(new Event('input')); nextRepeat = time + 120;
    } else if (current.ok && !previous.ok && document.activeElement?.tagName === 'BUTTON') document.activeElement.click();
    previous = current; frame = requestAnimationFrame(poll);
  }
  previous = null;
  dialog.addEventListener('close', () => { cancelAnimationFrame(frame); dialog.remove(); }, {once: true});
  dialog.showModal(); inputs[0].focus(); frame = requestAnimationFrame(poll);
}

// Start opens settings directly on the library, including Android without touch.
export function sensitivityShortcut(canOpen, t) {
  let held = true;
  function poll() {
    if (document.hidden || !canOpen() || document.querySelector('dialog[open]')) { held = true; requestAnimationFrame(poll); return; }
    let start = false;
    try { start = Array.from(navigator.getGamepads?.() || []).some(pad => pad?.connected && pad.mapping === 'standard' && pad.buttons[9]?.pressed); } catch { /* Retry transient failures. */ }
    if (!document.hidden && canOpen() && !document.querySelector('dialog[open]') && start && !held) openSensitivity(t);
    held = start; requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}
