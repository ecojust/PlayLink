// Browser-standard gamepad positions: south = confirm, east = back.
// Keep menu thresholds independent of in-game stick sensitivity.
const DEADZONE = 0.55;
const REPEAT_DELAY = 350;
const REPEAT_INTERVAL = 140;
const DIRECTIONS = new Set(['left', 'right', 'up', 'down']);

function pressed(pad, index) {
  const button = pad.buttons?.[index];
  return Boolean(button?.pressed || button?.value > 0.5);
}

function direction(pad) {
  const horizontal = Number(pressed(pad, 15)) - Number(pressed(pad, 14));
  const vertical = Number(pressed(pad, 13)) - Number(pressed(pad, 12));
  if (horizontal) return horizontal > 0 ? 'right' : 'left';
  if (vertical) return vertical > 0 ? 'down' : 'up';
  const x = Number(pad.axes?.[0]) || 0;
  const y = Number(pad.axes?.[1]) || 0;
  if (Math.max(Math.abs(x), Math.abs(y)) < DEADZONE) return null;
  return Math.abs(x) >= Math.abs(y)
    ? (x > 0 ? 'right' : 'left')
    : (y > 0 ? 'down' : 'up');
}

function controls(pad) {
  return {
    confirm: pressed(pad, 0),
    back: pressed(pad, 1),
    previousTab: pressed(pad, 4),
    nextTab: pressed(pad, 5),
    home: pressed(pad, 16) || (pressed(pad, 8) && pressed(pad, 9)),
  };
}

/** Pure edge/repeat sampler. A newly seen controller must release held inputs first. */
export function createGamepadSampler() {
  const states = new Map();
  return {
    reset() { states.clear(); },
    sample(gamepads, now) {
      const actions = [];
      const connections = [];
      const seen = new Set();
      for (const pad of Array.from(gamepads || [])) {
        if (!pad || pad.connected === false) continue;
        const key = `${pad.index}:${pad.id}:${pad.mapping}`;
        seen.add(key);
        connections.push({ index: pad.index, id: pad.id || 'Gamepad', mapping: pad.mapping || '' });
        // Unknown layouts can expose arbitrary button/axis indices (e.g. wheels).
        // Still report the device, but do not mistake its inputs for menu actions.
        if (pad.mapping !== 'standard') continue;
        const buttons = controls(pad);
        const currentDirection = direction(pad);
        let state = states.get(key);
        if (!state) {
          states.set(key, {
            buttons,
            direction: currentDirection,
            blockedDirection: Boolean(currentDirection),
            nextRepeat: now + REPEAT_DELAY,
          });
          continue;
        }
        // Home takes priority over confirm/back when buttons are pressed together.
        if (buttons.home && !state.buttons.home) {
          actions.push('home');
        } else if (!buttons.home) {
          for (const action of ['confirm', 'back', 'previousTab', 'nextTab']) {
            if (buttons[action] && !state.buttons[action]) actions.push(action);
          }
          if (!currentDirection) state.blockedDirection = false;
          if (!state.blockedDirection && currentDirection) {
            if (currentDirection !== state.direction) {
              actions.push(currentDirection);
              state.nextRepeat = now + REPEAT_DELAY;
            } else if (now >= state.nextRepeat) {
              actions.push(currentDirection);
              // Emit at most one step after a slow frame; never catch up in a burst.
              state.nextRepeat = now + REPEAT_INTERVAL;
            }
          }
        }
        state.buttons = buttons;
        state.direction = currentDirection;
      }
      for (const key of states.keys()) if (!seen.has(key)) states.delete(key);
      return { actions, connections };
    },
  };
}

/**
 * Start homepage input. onConnection receives [{index, id, mapping}].
 * onAction receives left/right/up/down/confirm/back/previousTab/nextTab/home.
 * Returns a function that releases listeners and the animation frame.
 */
export function createInput({ onAction = () => {}, onConnection = () => {}, onMode = () => {} } = {}) {
  const sampler = createGamepadSampler();
  let disposed = false;
  let frame = 0;
  let connectionKey = null;
  let active = false;

  function emit(action, mode) {
    onMode(mode);
    onAction(action);
  }

  function keydown(event) {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    const typing = event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
    if (typing && event.key !== 'Escape') return;
    const action = event.key === 'Escape' && event.shiftKey ? 'home' : ({
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      Enter: 'confirm', Escape: 'back',
    })[event.key];
    if (!action) return;
    event.preventDefault();
    if (event.repeat && !DIRECTIONS.has(action)) return;
    emit(action, 'keyboard');
  }

  function reset() {
    sampler.reset();
    active = false;
  }

  function blur() {
    // Focusing/navigating the game iframe also blurs its parent window, while
    // the document still has focus. Keep button edges intact through that move.
    if (!document.hasFocus()) reset();
  }

  function poll(now) {
    if (disposed) return;
    let pads = [];
    try { pads = navigator.getGamepads?.() || []; } catch { /* Unsupported or blocked by browser policy. */ }
    // hasFocus remains true for a focused child iframe. Keep Home available in games.
    const canRead = !document.hidden && document.hasFocus();
    if (!canRead || !active) sampler.reset();
    const { actions, connections } = sampler.sample(pads, now);
    const nextConnectionKey = JSON.stringify(connections);
    if (nextConnectionKey !== connectionKey) {
      connectionKey = nextConnectionKey;
      onConnection(connections);
    }
    active = canRead;
    if (canRead) for (const action of actions) emit(action, 'gamepad');
    frame = window.requestAnimationFrame(poll);
  }

  window.addEventListener('keydown', keydown);
  window.addEventListener('blur', blur);
  document.addEventListener('visibilitychange', reset);
  frame = window.requestAnimationFrame(poll);

  return function dispose() {
    disposed = true;
    window.cancelAnimationFrame(frame);
    window.removeEventListener('keydown', keydown);
    window.removeEventListener('blur', blur);
    document.removeEventListener('visibilitychange', reset);
    sampler.reset();
  };
}
