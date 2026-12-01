// The same nine actions arrive from the Manager, Android remote, phone room and Wi-Fi pad.
import { BUTTONS, createController, createInputReducer } from './input.js';

const neutralDrive = () => ({ steer: 0, throttle: 0, brake: 0, handbrake: false, active: false });
let drive = neutralDrive();
let app;
let menu;
let activePad = '';
let hadPad = false;
let blockAxes = false;
let focused = !document.hidden;
let previousMenu = false;
let resumeOnActive = false;
let animationFrame;
const blocked = new Set();
const merged = createInputReducer();
const english = new URLSearchParams(location.search).get('lang') === 'en';
const host = createController({
  side: 'left', top: '18%', width: 165, onSuspend: suspend, onResume: resume,
  onCancel(frame) {
    releaseDrive();
    // A replaced/disconnected controller still requires an intentional resume.
    if (frame.sourceChanged) { resumeOnActive = false; pause(); }
  }
});
const padStatus = document.createElement('span');
padStatus.className = 'horizon-pad-status';
padStatus.hidden = true;
padStatus.textContent = english ? '1P · Gamepad' : '1P · 标准手柄';
document.querySelector('#playlink-controller-panel').append(padStatus);

const style = document.createElement('style');
style.textContent = `
  #playlink-controller-panel {max-height:78vh}
  #playlink-controller-panel:has(.horizon-pad-status:not([hidden])) .ptv-status {display:none}
  .horizon-pad-status {background:#0c192bee;color:white;padding:3px 6px;border-radius:4px}
  .hd .hd-sound-hint.is-visible {pointer-events:auto;cursor:pointer}
  .hd [data-pad-focus] {outline:3px solid #ffb866;outline-offset:2px}
  .hd .horizon-controls {font-size:clamp(11px,1.4vw,14px);color:#d9e3e7;margin:10px 0 0;max-width:35em}
`;
document.head.append(style);

function pause() {
  if (app && !app.ctx.state.paused) app.ctx.events.emit('pause:toggle');
}

function releaseDrive() {
  drive = neutralDrive();
  blockAxes = true;
  merged.cancel();
  app?.controls.release();
}

function isActive() {
  return !document.hidden && (window.PlayLinkPC?.active ?? focused);
}

function suspend(reason) {
  releaseDrive();
  if (reason === 'network' || reason === 'suspend' || !window.PlayLinkPC) {
    resumeOnActive = false;
    pause();
  } else if (!isActive() && app) {
    if (!app.ctx.state.paused) {
      pause();
      resumeOnActive = true;
    }
    app.audio.ac?.suspend().catch(() => {});
  }
  syncRadio();
}

function resume() {
  if (!isActive()) return;
  if (resumeOnActive && app?.ctx.state.paused) app.ctx.events.emit('pause:toggle');
  resumeOnActive = false;
  enableSound();
}

function currentMenu() {
  const hud = app.hud;
  if (hud.help.open) return hud.help.el;
  if (hud.drawer.open) return hud.drawer.el;
  if (hud.photo.open) return hud.photo.el;
  if (app.ctx.state.paused) return hud.pauseMenu.el;
  return null;
}

function back() {
  const hud = app.hud;
  if (hud.help.open) hud.showHelp(false);
  else if (hud.drawer.open) hud.openDrawer(false);
  else if (hud.photo.open) app.ctx.events.emit('photo:toggle');
  else app.ctx.events.emit('pause:toggle');
}

function focusControl(el) {
  if (!el) return;
  document.querySelector('[data-pad-focus]')?.removeAttribute('data-pad-focus');
  el.setAttribute('data-pad-focus', '');
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function navigate(target, pressed) {
  const controls = [...target.querySelectorAll('button:not([disabled]),input[type=range]')]
    .filter(el => el.getClientRects().length && !el.closest('[hidden],[inert]'));
  if (!controls.length) return;
  let index = controls.indexOf(document.activeElement);
  if (index < 0) {
    index = 0;
    focusControl(controls[0]);
  }
  const control = controls[index];
  const horizontal = Number(!!pressed.RIGHT) - Number(!!pressed.LEFT);
  if (horizontal && control.type === 'range') {
    if (horizontal < 0) control.stepDown();
    else control.stepUp();
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const step = Number(!!pressed.DOWN) - Number(!!pressed.UP) || horizontal;
  if (step) focusControl(controls[(index + step + controls.length) % controls.length]);
  if (pressed.A && control.type !== 'range') control.click();
}

// Leave the upstream keyboard and touch driving handlers in place. Only claim menu keys.
const menuKeys = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  Enter: 'A', NumpadEnter: 'A', Space: 'A', Backspace: 'B' };
const claimed = new Set();
window.addEventListener('keydown', event => {
  const key = menuKeys[event.code];
  const target = app && currentMenu();
  if (!key || !target || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  claimed.add(event.code);
  if (event.repeat && (key === 'A' || key === 'B')) return;
  if (key === 'B') back();
  else navigate(target, { [key]: true });
}, true);
window.addEventListener('keyup', event => {
  if (!claimed.delete(event.code)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
window.addEventListener('blur', () => { focused = false; claimed.clear(); });
window.addEventListener('focus', () => { focused = true; resume(); });

// Use the resolved camera mode so keyboard, settings, touch and controller switches agree.
const radio = new Audio();
radio.preload = 'none';
radio.loop = true;
radio.src = new URL('./traveling-light.mp3', import.meta.url).href;
let radioActive = false;
let radioRequest = 0;
let radioError = '';

function syncRadio(retry = false) {
  const active = !!app && app.ctx.state.cameraMode === 'cockpit' && !app.ctx.state.paused
    && !app.hud.photo.open && isActive() && !app.audio.muted;
  if (active && radio.volume !== app.audio.volume) radio.volume = app.audio.volume;
  if (active === radioActive && !(active && retry && radio.paused)) return;
  radioActive = active;
  const request = ++radioRequest;
  radioError = '';
  if (!active) {
    radio.pause();
    return;
  }
  if (radio.error) radio.load();
  radio.play().catch(error => {
    if (request !== radioRequest) return; // A later camera or pause event superseded this play.
    radioError = error.name === 'NotAllowedError' ? 'blocked' : 'failed';
  });
}

function enableSound() {
  if (!app || app.audio.muted || !isActive()) return;
  // Request both outputs in this input callback; WebKit can require a gesture for either.
  app.audio.resume();
  syncRadio(true);
}

function updateSoundHint() {
  const hint = app.hud.soundHint;
  const retryTrack = radioActive && radioError === 'failed';
  const label = retryTrack
    ? (english ? 'Retry cockpit music' : '重新播放车内音乐')
    : (english ? 'Enable game audio' : '点击启用游戏声音');
  if (hint.textContent !== label) hint.textContent = label;
  const needsGesture = !app.audio.muted && !app.audio.started;
  hint.classList.toggle('is-visible', isActive() && (needsGesture || !!radioError));
}

window.addEventListener('keydown', () => syncRadio(true), true);
window.addEventListener('pointerup', () => syncRadio(true), true);
window.addEventListener('blur', () => syncRadio());
document.addEventListener('visibilitychange', () => document.hidden ? syncRadio() : resume());

function browserPad() {
  try {
    const pads = Array.from(navigator.getGamepads?.() || []).filter(pad => pad?.connected);
    return pads.find(pad => pad.mapping === 'standard') || pads[0];
  } catch { return null; } // Embedded views may disable Gamepad API through Permissions Policy.
}

function readPad(pad, inMenu) {
  const amount = index => {
    const button = pad.buttons[index];
    return typeof button === 'number' ? button : button?.value || Number(!!button?.pressed);
  };
  const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
  const throttle = amount(7), brake = amount(6);
  if (Math.abs(x) < .15 && Math.abs(y) < .35 && throttle < .05 && brake < .05) blockAxes = false;
  const axis = direction => inMenu && !blockAxes && direction > .45;
  return {
    buttons: {
      UP: amount(12) > .5 || axis(-y), DOWN: amount(13) > .5 || axis(y),
      LEFT: amount(14) > .5 || axis(-x), RIGHT: amount(15) > .5 || axis(x),
      A: amount(0) > .5, B: amount(1) > .5, X: amount(2) > .5, Y: amount(3) > .5,
      START: amount(9) > .5
    },
    // Keep the upstream steering curve and trigger dead zones.
    steer: blockAxes ? 0 : Math.sign(x) * Math.min(1, Math.max(0, Math.abs(x) - .11) / .89) ** 1.6,
    throttle: !blockAxes && throttle >= .04 ? throttle : 0,
    brake: !blockAxes && brake >= .04 ? brake : 0
  };
}

function install(engine) {
  app = engine;
  app.hud.soundHint.addEventListener('click', enableSound);
  // Camera controls update the resolved camera synchronously in these handlers.
  // Play inside the original keyboard/click event when it grants media activation.
  for (const event of ['camera:set', 'camera:cycle', 'photo:toggle', 'pause:toggle', 'audio:toggle']) {
    app.ctx.events.on(event, () => syncRadio(true));
  }
  app.ctx.events.on('pause:toggle', () => { resumeOnActive = false; });
  // update() merges this source with the game's own keyboard and touch controls.
  // Having one owner for the browser pad also prevents camera and autopilot double toggles.
  app.controls._readGamepad = () => drive;
  const guide = document.createElement('p');
  guide.className = 'horizon-controls';
  guide.textContent = english
    ? '↑ Gas · ↓ Brake / reverse · ← → Steer · A Handbrake / confirm · B Reset / back · X Autopilot · Y Camera · START Pause / resume'
    : '↑ 油门 · ↓ 刹车 / 倒车 · ← → 转向 · A 手刹 / 确认 · B 复位 / 返回 · X 自动驾驶 · Y 视角 · START 暂停 / 继续';
  app.hud.pauseMenu.el.querySelector('.hd-pause__panel').append(guide);
  if (window.PureGameHost && !window.PlayLinkPC) pause(); // Offer phone pairing before the first drive on TV.
  if (isActive() && !app.ctx.state.paused) enableSound();
  else if (!isActive() && window.PlayLinkPC) suspend('focus');
}

function tick() {
  animationFrame = requestAnimationFrame(tick);
  if (!app && window.__app) install(window.__app);
  if (app) {
    syncRadio();
    updateSoundHint();
  }
  const frame = host.poll();
  const target = app && currentMenu();
  host.setPlaying(!!app && !target);
  const canPollPad = !frame.connected && isActive() && focused;
  const pad = canPollPad ? browserPad() : null;
  const identity = pad ? pad.index + ':' + pad.id : '';
  if ((canPollPad || frame.connected) && identity !== activePad) {
    if (activePad) { releaseDrive(); resumeOnActive = false; pause(); }
    if (hadPad && identity) { merged.cancel(); blockAxes = true; }
    if (identity) hadPad = true;
    activePad = identity;
  }
  padStatus.hidden = !pad;
  if (target !== menu) {
    if (target) app.controls.release();
    document.querySelector('[data-pad-focus]')?.removeAttribute('data-pad-focus');
    menu = target;
  }
  // A stick used to select Resume must return to center before steering again.
  if (previousMenu && !target) blockAxes = true;
  const sample = pad && readPad(pad, !!target);
  const buttons = {};
  for (const key of BUTTONS) {
    const down = frame.buttons[key] || !!sample?.buttons[key];
    if (!down) blocked.delete(key);
    buttons[key] = down && !blocked.has(key);
    if (target && down) blocked.add(key);
  }
  previousMenu = !!target;
  const input = merged.read({}, buttons);
  drive = neutralDrive();
  if (!app || !isActive() || frame.cancelled || input.cancelled) return;
  const pressed = input.pressed;
  if (!app.audio.started && Object.values(pressed).some(Boolean)) enableSound();
  if (pressed.START || (target && pressed.B)) { back(); return; }
  if (target) {
    if (app.hud.photo.open && Object.values(pressed).some(Boolean)) app.hud.photo.idle = 0;
    navigate(target, pressed);
    return;
  }
  if (pressed.B) app.ctx.events.emit('car:reset');
  if (pressed.X) app.ctx.events.emit('autopilot:toggle');
  if (pressed.Y) app.ctx.events.emit('camera:cycle');
  drive.steer = Number(input.buttons.RIGHT) - Number(input.buttons.LEFT) || sample?.steer || 0;
  drive.throttle = Math.max(Number(input.buttons.UP), sample?.throttle || 0);
  drive.brake = Math.max(Number(input.buttons.DOWN), sample?.brake || 0);
  drive.handbrake = input.buttons.A;
  drive.active = drive.handbrake || Math.abs(drive.steer) > .06 || drive.throttle > .15 || drive.brake > .15;
}
animationFrame = requestAnimationFrame(tick);
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  cancelAnimationFrame(animationFrame);
  radioRequest++;
  radio.pause();
  radio.removeAttribute('src');
  radio.load();
  host.destroy();
});
