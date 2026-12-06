import { checkpointMenu } from './checkpoint.js';
import { createController } from './host/standard-gamepad.js';

// Long Wind samples this adapter once per input frame. The upstream game still
// combines the resulting pad with its keyboard, mouse and touchscreen inputs.
const currentGame = () => window.__full?.game;
let active = false;
let hadSample = false;
let rearm = false;
let usedModifier = false;
let attacking = false;
let lastState = '';
const blocked = new Set();
const faceBindings = new Map();

function cancel() {
  if (active) currentGame()?.setPaused(true);
  rearm = true;
  usedModifier = false;
  faceBindings.clear();
}

const host = createController({ side: 'right', width: 174, onCancel: cancel, onSuspend: cancel });

function chooseMenu(edges) {
  const items = [...document.querySelectorAll('.pause.on button[data-act], .pause.on .qo')]
    .filter(item => item.getClientRects().length);
  if (!items.length) return;
  const index = items.indexOf(document.activeElement);
  if (edges.START || edges.B) {
    currentGame()?.setPaused(false);
  } else if (edges.LEFT || edges.UP || edges.RIGHT || edges.DOWN) {
    const step = edges.RIGHT || edges.DOWN ? 1 : -1;
    const item = items[index < 0 ? 0 : (index + step + items.length) % items.length];
    if (!item.matches('button')) item.tabIndex = -1;
    item.focus({ preventScroll: true, focusVisible: true });
  } else if (edges.A) {
    const item = items[Math.max(index, 0)];
    // Upstream HUD buttons use pointerdown; quality and chapter options use click.
    if (item.dataset.act) item.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    else item.click();
  }
}

function remotePad(frame) {
  const { buttons: keys, pressed, released } = frame;
  const dx = Number(keys.RIGHT) - Number(keys.LEFT);
  const dy = Number(keys.DOWN) - Number(keys.UP);
  const buttons = Array(17).fill(false);
  // Assign the chord on press so releasing the modifier before the face button
  // cannot turn a sword-qi strike into a second, unintended light attack.
  if (pressed.Y) usedModifier = false;
  for (const [key, regular, modified] of [['A', 2, 6], ['B', 0, 1], ['X', 5, 10]]) {
    if (pressed[key]) faceBindings.set(key, keys.Y ? modified : regular);
    if (!keys[key]) faceBindings.delete(key);
    if (faceBindings.has(key)) buttons[faceBindings.get(key)] = true;
  }
  if (keys.Y && (dx || dy || keys.A || keys.B || keys.X)) usedModifier = true;
  buttons[4] = released.Y && !usedModifier;
  buttons[9] = keys.START;
  const looking = keys.Y && !buttons[10];
  return { axes: looking ? [0, 0, dx, dy] : [dx, dy, 0, 0], buttons };
}

function gamepad(buttons = [], axes = [0, 0, 0, 0]) {
  return [{ connected: true, mapping: 'standard', axes,
    buttons: buttons.map(pressed => ({ pressed, value: Number(pressed) })) }];
}

let blockAxes = false;
let previousButtons = [];
let axesHeld = false;
window.longWindControls = {
  get attacking() { return attacking; },
  pads() {
    const frame = host.poll();
    const native = host.activeDevice();
    const game = currentGame();
    const state = game?.state || 'boot';
    const changed = state !== lastState;
    lastState = state;
    host.setPlaying(state === 'playing');
    attacking = false;

    active = frame.connected;
    const remoteKey = Object.values(frame.buttons).some(Boolean);
    const previouslySampled = hadSample;
    hadSample = active || remoteKey;
    if (!hadSample && !previouslySampled) return [];
    let { axes, buttons } = native ? {
      axes: Array.from(native.axes),
      buttons: Array.from(native.buttons, b => b.pressed || b.value > 0.5)
    } : remotePad(frame);

    // Flush the upstream latch with a neutral sample on loss. Inputs held
    // through reconnect, suspend or the transition out of a menu must re-arm.
    const suppress = frame.cancelled || document.hidden;
    const reset = suppress || rearm && !!native;
    const enteringPlay = changed && state === 'playing';
    const moving = axes.some(value => Math.abs(value) > 0.18);
    if (reset || enteringPlay) {
      buttons.forEach((down, index) => {
        if (down && (reset || previousButtons[index])) blocked.add(index);
      });
      blockAxes = moving && (reset || axesHeld);
    }
    previousButtons = buttons;
    axesHeld = moving;
    if (active) rearm = false;
    buttons = buttons.map((down, index) => {
      if (!down) blocked.delete(index);
      return down && !blocked.has(index);
    });
    if (!moving) blockAxes = false;
    if (suppress) return gamepad();

    if (state === 'paused') {
      chooseMenu(frame.pressed);
      return gamepad();
    }
    if (state === 'title' && checkpointMenu(frame.pressed)) return gamepad();
    if (state === 'title' || state === 'victory' || state === 'defeat') {
      // Upstream starts on dodge/light, retries defeats on light and advances
      // victorious chapters on any edge. START and confirm work on all three.
      return gamepad([false, false, frame.pressed.START || frame.pressed.A || frame.pressed.X]);
    }
    // Two native button indices share each of these upstream action latches.
    buttons[4] = buttons[11] = !!(buttons[4] || buttons[11]);
    buttons[3] = buttons[7] = !!(buttons[3] || buttons[7]);
    attacking = !!buttons[2];
    return gamepad(buttons, blockAxes ? [0, 0, 0, 0] : axes);
  }
};
