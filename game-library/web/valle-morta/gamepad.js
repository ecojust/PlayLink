import { createController } from './host/standard-gamepad.js';

const game = () => window.__vm?.game;
const clamp = value => Math.max(-1, Math.min(1, value));
let frame, pad, selecting = false, modified = false;
const suppressed = new Set();
const blockedExtra = new Set();
let pending = {};

function pause() {
  for (const index of [6, 7, 10, 11]) blockedExtra.add(index);
  pending = {};
  modified = false;
  if (game()?.state === 'playing') {
    document.exitPointerLock?.();
    game().pause();
  }
}

const host = createController({ onCancel: pause, onSuspend: pause });
const english = new URLSearchParams(location.search).get('lang') === 'en';
const help = english
  ? '↑↓ Move · ←→ Turn · Hold Y + ↑↓ to look, Y + ←→ to strafe · A Fire · B Jump · X Reload / interact · Tap Y to switch weapon · START Pause'
  : '↑↓ 前后移动 · ←→ 转向 · 按住 Y 加 ↑↓ 抬头低头、加 ←→ 平移 · A 射击 · B 跳跃 · X 装填/互动 · 轻按 Y 换武器 · START 暂停';

function menu(edges) {
  const screen = document.querySelector('#ui .screen.show');
  if (!screen) return;
  const items = [...screen.querySelectorAll('button:enabled, input:enabled')]
    .filter(element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible');
  if (!items.length) return;
  if (edges.B) {
    const back = screen.querySelector('[data-act="back"], [data-act="resume"], [data-act="quit"]');
    if (back) activate(back);
    return;
  }
  let index = items.indexOf(document.activeElement);
  if (items[index]?.type === 'range' && (edges.LEFT || edges.RIGHT)) {
    const slider = items[index];
    if (edges.LEFT) slider.stepDown(); else slider.stepUp();
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const forward = edges.DOWN || edges.RIGHT;
  if (forward || edges.UP || edges.LEFT) {
    index = index < 0 ? 0 : (index + (forward ? 1 : -1) + items.length) % items.length;
    items[index].focus();
  } else if (edges.A || edges.START) {
    activate(items[Math.max(0, index)]);
  } else if (index < 0 && frame.connected) {
    items[0].focus({ preventScroll: true });
  }
}

function activate(element) {
  selecting = true;
  try {
    element.focus({ preventScroll: true });
    element.click();
  } finally {
    selecting = false;
  }
  for (const [key, down] of Object.entries(frame.buttons)) if (down) suppressed.add(key);
}

// The existing touch, mouse and keyboard inputs have already been sampled here.
// Controller additions are scoped to a single simulation step, including quick taps.
window.valleControls = {
  get selecting() { return selecting; },
  get connected() { return frame?.connected === true; },
  apply(player, dt) {
    if (!frame || game()?.state !== 'playing') return;
    const held = key => frame.buttons[key] && !suppressed.has(key);
    let horizontal = Number(held('RIGHT')) - Number(held('LEFT'));
    let vertical = Number(held('DOWN')) - Number(held('UP'));
    const aiming = held('Y');
    let forward = aiming ? 0 : -vertical;
    let strafe = aiming ? horizontal : 0;
    let lookX = aiming ? 0 : horizontal;
    let lookY = aiming ? vertical : 0;
    const i = player.input;
    if (pad) {
      const axis = index => Math.abs(pad.axes[index] || 0) > 0.16 ? pad.axes[index] : 0;
      // The shared adapter folds the left stick into the D-pad for menus.
      // In gameplay each stick retains its usual analog function.
      horizontal = Number(!!pad.buttons[15]?.pressed) - Number(!!pad.buttons[14]?.pressed);
      vertical = Number(!!pad.buttons[13]?.pressed) - Number(!!pad.buttons[12]?.pressed);
      forward = -axis(1) - (aiming ? 0 : vertical);
      strafe = axis(0) + (aiming ? horizontal : 0);
      lookX = axis(2) + (aiming ? 0 : horizontal);
      lookY = axis(3) + (aiming ? vertical : 0);
      const extra = index => !blockedExtra.has(index) && !!pad.buttons[index]?.pressed;
      i.ads ||= extra(6);
      i.fire ||= extra(7);
      i.sprint ||= extra(10);
      i.crouch ||= extra(11);
    }
    i.fwd = clamp(i.fwd + forward);
    i.strafe = clamp(i.strafe + strafe);
    player.touchLook(clamp(lookX) * 2.15 * dt, clamp(lookY) * 1.6 * dt);
    i.fire ||= held('A') || !!pending.fire;
    i.ads ||= aiming;
    i.jump ||= (!aiming && held('B')) || !!pending.jump;
    for (const name of ['bandage', 'interact', 'reload', 'next', 'roll', 'prone']) i[name] ||= !!pending[name];
    if (pending.ability) i.ability = pending.ability;
    pending = {};
  }
};

function tick() {
  requestAnimationFrame(tick);
  frame = host.poll();
  pad = host.activeDevice();
  if (pad) for (const index of blockedExtra) if (!pad.buttons[index]?.pressed) blockedExtra.delete(index);
  const playing = game()?.state === 'playing';
  host.setPlaying(playing);
  for (const key of suppressed) if (!frame.buttons[key]) suppressed.delete(key);
  if (!game() || frame.cancelled || document.hidden) return;
  if (!playing) {
    const foot = document.querySelector('.screen.menu .foot');
    if (foot && foot.textContent !== help) foot.textContent = help;
    menu(frame.pressed);
    return;
  }
  const { pressed, buttons, released } = frame;
  if (pressed.START) { pause(); return; }
  if (pressed.Y) modified = false;
  if (buttons.Y && ['LEFT','RIGHT','UP','DOWN','A','B','X'].some(key => buttons[key])) modified = true;
  if (released.Y && !modified) pending.next = true;
  if (pressed.A && !suppressed.has('A')) pending.fire = true;
  if (buttons.Y) {
    if (pressed.B) pending.bandage = true;
    if (pressed.X) {
      if (buttons.UP) pending.ability = 2;
      else if (buttons.DOWN) pending.ability = 3;
      else if (buttons.LEFT) pending.prone = true;
      else if (buttons.RIGHT) pending.roll = true;
      else pending.ability = 1;
    }
  } else {
    if (pressed.B) pending.jump = true;
    if (pressed.X) { pending.reload = true; pending.interact = true; }
  }
}
requestAnimationFrame(tick);

// Arrow keys navigate the upstream menus; WASD and mouse keep their upstream behavior in a run.
addEventListener('keydown', event => {
  if (!game() || game().state === 'playing' || !frame) return;
  const key = { ArrowUp:'UP', ArrowDown:'DOWN', ArrowLeft:'LEFT', ArrowRight:'RIGHT', Enter:'A', Escape:'B' }[event.code];
  if (!key) return;
  event.preventDefault();
  if (!event.repeat) menu({ [key]: true });
}, true);
