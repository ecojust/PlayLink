// Sample exactly once per game frame, including menus. The native snapshot
// and desktop bridge both consume short presses during sampling.
import { createInputReducer } from './host/input.js';

const padIndices = {
  A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, SKILL: 7, START: 9,
  UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15,
};
const bindings = {
  KeyW: 'UP', ArrowUp: 'UP', KeyS: 'DOWN', ArrowDown: 'DOWN',
  KeyA: 'LEFT', ArrowLeft: 'LEFT', KeyD: 'RIGHT', ArrowRight: 'RIGHT',
  Space: 'A', Enter: 'ENTER', NumpadEnter: 'ENTER', Escape: 'ESC',
  KeyB: 'BUILD', KeyC: 'X', KeyI: 'Y', Tab: 'Y', KeyN: 'NIGHT', KeyG: 'GUARD',
  KeyR: 'SKILL', KeyQ: 'LB', KeyE: 'RB', KeyF: 'FOOD', KeyH: 'HEAL', KeyT: 'TORCH',
};
for (let n = 1; n <= 9; n++) bindings['Digit' + n] = 'SLOT' + n;

function samplePad() {
  let pad;
  try {
    pad = Array.from(navigator.getGamepads?.() || []).find(p => p?.connected);
  } catch {
    // Embedded pages can restrict the Gamepad API while pureTV input still works.
  }
  if (!pad) return null;
  const buttons = {};
  for (const [name, index] of Object.entries(padIndices)) buttons[name] = !!pad.buttons[index]?.pressed;
  const axes = [0, 1, 2].map(i => Math.abs(pad.axes[i] || 0) > .2 ? pad.axes[i] : 0);
  return { source: 'pad:' + pad.index + ':' + pad.id, buttons, axes };
}

export function createControls() {
  const held = new Map(), taps = new Set();
  const desktop = createInputReducer();
  let previous = new Set(), blocked = new Set(), source = '';
  let reset = false, seenController = false;
  let active = true;

  addEventListener('keydown', event => {
    const action = bindings[event.code];
    if (!action || !active || event.ctrlKey || event.metaKey || event.altKey ||
        event.target?.matches?.('input, textarea, select, [contenteditable=true]')) return;
    event.preventDefault();
    if (!event.repeat) {
      held.set(event.code, action);
      taps.add(action);
    }
  });
  addEventListener('keyup', event => held.delete(event.code));

  function suspend() {
    active = false;
    reset = true;
    held.clear();
    taps.clear();
    desktop.cancel();
  }
  addEventListener('blur', suspend);
  addEventListener('focus', () => { active = !document.hidden; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    else active = true;
  });

  function read() {
    let host;
    if (window.PureTVGameRoom) {
      host = window.PureTVGameRoom.poll();
    } else {
      let snapshot;
      try { snapshot = JSON.parse(window.PureGameHost?.snapshot() || '{}'); }
      catch { snapshot = {}; }
      host = desktop.read(snapshot);
    }

    // Android remotes can also deliver buttons directly through PureGame.key().
    const pad = host.connected ? null : samplePad();
    const nextSource = host.source || pad?.source || '';
    const sourceChanged = nextSource !== source;
    const cancelled = reset || host.cancelled || (sourceChanged && !!source);
    if (host.cancelled) {
      held.clear();
      taps.clear();
    }
    const down = new Set();
    for (const [name, value] of Object.entries(host.buttons)) if (value) down.add(name);
    for (const [name, value] of Object.entries(pad?.buttons || {})) if (value) down.add(name);
    const [axisX, axisY, axisTurn] = pad?.axes || [0, 0, 0];
    if (axisX < -.55) down.add('NAVLEFT');
    if (axisX > .55) down.add('NAVRIGHT');
    if (axisY < -.55) down.add('NAVUP');
    if (axisY > .55) down.add('NAVDOWN');
    if (cancelled || !active || (sourceChanged && seenController)) blocked = new Set(down);
    for (const button of blocked) {
      if (!down.has(button)) blocked.delete(button);
      else down.delete(button);
    }
    if (nextSource) seenController = true;
    source = nextSource;
    reset = false;
    if (active && !cancelled) for (const key of held.values()) down.add(key);

    const pressed = name => active && !cancelled && (taps.has(name) || (down.has(name) && !previous.has(name)));
    const axis = (negative, positive, analog = 0) => {
      if (!active || cancelled) return 0;
      if (down.has(positive) || down.has(negative)) return Number(down.has(positive)) - Number(down.has(negative));
      return analog;
    };
    const menuStep = (negative, positive) => Number(pressed(positive) || pressed('NAV' + positive)) -
      Number(pressed(negative) || pressed('NAV' + negative));
    let slot = 0;
    for (let n = 1; n <= 9; n++) if (pressed('SLOT' + n)) slot = n;
    const frame = {
      controller: host.connected ? 'room' : pad ? 'pad' : '',
      x: axis('LEFT', 'RIGHT', axisX), y: axis('UP', 'DOWN', axisY),
      turn: axis('LB', 'RB', axisTurn), act: down.has('A') || pressed('A'), actPressed: pressed('A'),
      build: pressed('B') || pressed('BUILD'), craft: pressed('X'), bag: pressed('Y'),
      night: pressed('NIGHT'), guard: pressed('GUARD'), skill: pressed('SKILL'),
      food: pressed('FOOD'), heal: pressed('HEAL'), torch: pressed('TORCH'),
      confirm: pressed('ENTER') || pressed('A'), back: pressed('ESC') || pressed('B'),
      pause: pressed('START') || pressed('ESC'), start: pressed('START') || pressed('ENTER'),
      menuX: menuStep('LEFT', 'RIGHT'), menuY: menuStep('UP', 'DOWN'), slot, cancelled,
    };
    previous = down;
    taps.clear();
    return frame;
  }
  return { read, setPlaying(value) { window.PureTVGameRoom?.setPlaying(value); } };
}
