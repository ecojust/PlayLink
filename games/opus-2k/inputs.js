import { createRoomView } from './room.js';

export const controlsHelp = [
  ['移动', 'WASD / 方向键', '左摇杆 / 十字键', '方向键 / 摇杆'],
  ['传球 / 换防', 'J', 'A', 'A'],
  ['蓄力投篮（松开出手） / 盖帽、篮板', 'K', 'X', 'X'],
  ['变向 / 抢断', 'L', 'B', 'B'],
  ['后撤步 / 贴防', 'U', 'Y', '轻按 Y'],
  ['冲刺', 'Shift', 'RT / R2', '按住 Y'],
  ['暂停 / 继续', 'P / Esc', 'START', 'START'],
  ['菜单选择 / 确认 / 返回', '方向键 / Enter / Esc', '方向 / A / B', '方向 / A / B']
].map(([action, keyboard, pad, remote]) => ({ action, keyboard, pad, remote }));

const keyMap = {
  KeyW: 'UP', ArrowUp: 'UP', KeyS: 'DOWN', ArrowDown: 'DOWN',
  KeyA: 'LEFT', ArrowLeft: 'LEFT', KeyD: 'RIGHT', ArrowRight: 'RIGHT',
  KeyJ: 'A', KeyK: 'X', KeyL: 'B', KeyU: 'Y', ShiftLeft: 'RUN', ShiftRight: 'RUN',
  Enter: 'OK', NumpadEnter: 'OK', Escape: 'ESC', KeyP: 'START'
};
const nativeKeys = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  Enter: 'A', Start: 'START', p: 'START', Select: 'Y', A: 'A', B: 'B', X: 'X', Y: 'Y', b: 'B' };
const menuKeys = ['up', 'down', 'left', 'right', 'confirm', 'back', 'start'];
const gameKeys = ['shoot', 'pass', 'skill', 'post', 'sprint'];
const edgeKeys = [...gameKeys, ...menuKeys];
const neutral = () => ({ x: 0, z: 0 });

function vector(x = 0, z = 0, dead = 0) {
  const length = Math.hypot(x, z);
  if (!Number.isFinite(length) || length <= dead) return neutral();
  const scale = Math.min(1, (length - dead) / (1 - dead)) / length;
  return { x: x * scale, z: z * scale };
}

function directions(b) {
  return vector(+!!b.RIGHT - +!!b.LEFT, +!!b.DOWN - +!!b.UP);
}

function sample(buttons, axes, post = buttons.Y, sprint = buttons.RUN) {
  return { ...axes, shoot: !!buttons.X, pass: !!buttons.A, skill: !!buttons.B, post: !!post, sprint: !!sprint,
    up: axes.z < -.45, down: axes.z > .45, left: axes.x < -.45, right: axes.x > .45,
    confirm: !!(buttons.A || buttons.OK), back: !!(buttons.B || buttons.ESC), start: !!buttons.START, escape: !!buttons.ESC };
}

function browserPads() {
  let pads;
  try { pads = navigator.getGamepads?.(); } catch { return []; }
  return Array.from(pads || []).filter(p => p?.connected && p.mapping === 'standard').map(p => {
    const down = i => !!(p.buttons[i]?.pressed || p.buttons[i]?.value > .5);
    const buttons = { A: down(0), B: down(1), X: down(2), Y: down(3), RUN: down(7),
      START: down(9), UP: down(12), DOWN: down(13), LEFT: down(14), RIGHT: down(15) };
    const dpad = directions(buttons);
    const axes = dpad.x || dpad.z ? dpad : vector(p.axes[0], p.axes[1], .16);
    return { id: 'pad:' + p.index + ':' + p.id, label: '手柄 ' + (p.index + 1), buttons, axes };
  });
}

function hostPads(snapshot) {
  const rows = Array.isArray(snapshot.players) ? snapshot.players : [];
  return rows.filter(p => p?.connected && (p.id === 1 || p.id === 2)).sort((a, b) => a.id - b.id).map(p => {
    const wifi = p.transport === 'wifi';
    const buttons = wifi ? p.buttons || {} : { A: p.a, B: p.b, X: p.buttonX, Y: p.buttonY, START: p.start };
    const enabled = p.inputActive !== false && snapshot.inputActive !== false && snapshot.inputEnabled !== false;
    return { id: (wifi ? 'wifi:' : 'phone:') + p.id, label: (wifi ? '无线手柄 ' : '手机手柄 ') + p.id, buttons: enabled ? buttons : {},
      axes: enabled ? (wifi ? directions(buttons) : vector(p.x, p.y, .1)) : neutral(),
      epoch: [p.controllerId, p.session, p.cancelSeq, enabled].join(':'), modifiedY: true };
  });
}

function merge(a = {}, b = {}) {
  const axes = vector((a.x || 0) + (b.x || 0), (a.z || 0) + (b.z || 0));
  for (const k of edgeKeys) axes[k] = !!(a[k] || b[k]);
  return axes;
}

function playerFrame(now, previous, playing) {
  const active = playing ? now : neutral();
  const pressed = k => !!active[k] && !previous[k];
  return { x: active.x, z: active.z, sprint: !!active.sprint, shoot: !!active.shoot, pass: !!active.pass,
    skill: !!active.skill, post: !!active.post, passPressed: pressed('pass'), shootPressed: pressed('shoot'),
    shootReleased: playing && !active.shoot && !!previous.shoot, movePressed: pressed('skill'),
    backPressed: pressed('post'), reboundPressed: pressed('shoot') };
}

export function createInputs() {
  const held = new Map(), pulses = new Set(), devices = new Map();
  const roomView = createRoomView();
  let previous = [neutral(), neutral()], seats = [null, null];
  let previousMode = null, previousPlay = false, previousDevices = new Set();
  let matchStarted = false;
  let room = {}, readRoomAt = -Infinity, interrupted = false, focused = true;

  function setKey(id, action, down) {
    if (!action) return;
    if (down) {
      if (!held.has(id)) pulses.add(action);
      held.set(id, action);
    } else held.delete(id);
  }
  function keyboard(event) {
    if (event.target?.matches?.('input, textarea, select, [contenteditable=true]') || event.ctrlKey || event.metaKey || event.altKey) return;
    const action = keyMap[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) setKey(event.code, action, event.type === 'keydown');
  }
  function suspend() {
    held.clear();
    pulses.clear();
    interrupted = true;
  }
  addEventListener('keydown', keyboard);
  addEventListener('keyup', keyboard);
  addEventListener('blur', () => { focused = false; suspend(); });
  addEventListener('focus', () => { focused = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  window.PureGame = {
    key: (key, down) => setKey('tv:' + key, nativeKeys[key], down),
    roomInfo: value => { room = value || {}; },
    networkChanged(value) { room = value || {}; suspend(); },
    focus(value) { focused = !!value; if (!focused) suspend(); },
    suspend(value) { if (value) suspend(); },
    resume() {}
  };

  function readDevice(device, playing, time, reset) {
    const memory = devices.get(device.id) || { prior: {}, blocked: new Set(), ySince: null };
    const fresh = !previousDevices.has(device.id);
    const changed = !fresh && memory.epoch !== device.epoch;
    memory.epoch = device.epoch;
    const buttons = device.buttons;
    const longY = memory.ySince !== null && time - memory.ySince >= 220;
    let post = buttons.Y, sprint = buttons.RUN;
    if (device.modifiedY) {
      post = !buttons.Y && memory.ySince !== null && !longY;
      sprint = !!buttons.Y && longY;
      if (buttons.Y && memory.ySince === null) memory.ySince = time;
      if (!buttons.Y) memory.ySince = null;
    }
    const raw = sample(buttons, device.axes, post, sprint);
    if (raw.escape && playing) raw.start = true;
    const cancel = reset || changed || (fresh && device.id !== 'keyboard');
    const enterPlay = playing !== previousPlay;
    // Quarantine buttons held through a rejoin, focus change, or UI transition.
    for (const key of edgeKeys) {
      if (raw[key] && (cancel || (enterPlay && memory.prior[key]))) memory.blocked.add(key);
      if (!raw[key]) memory.blocked.delete(key);
    }
    if (device.modifiedY && (cancel || enterPlay) && buttons.Y) memory.ignoreY = true;
    if (memory.ignoreY) {
      raw.post = raw.sprint = false;
      if (!buttons.Y) memory.ignoreY = false;
    }
    if (cancel && (raw.x || raw.z)) memory.blockAxes = true;
    if (!raw.x && !raw.z) memory.blockAxes = false;
    const result = { ...raw };
    if (memory.blockAxes || reset) result.x = result.z = 0;
    for (const key of memory.blocked) result[key] = false;
    const menu = {};
    for (const key of menuKeys) menu[key] = !!result[key] && !memory.prior[key] && !cancel;
    memory.prior = raw;
    devices.set(device.id, memory);
    return { state: result, menu, changed };
  }

  return { poll({ twoPlayer = false, playing = false, inMatch } = {}) {
    const time = performance.now();
    const local = Object.fromEntries([...held.values(), ...pulses].map(k => [k, true]));
    pulses.clear();
    let snapshot = {};
    try {
      if (time - readRoomAt >= 1000 && window.PureGameHost?.getInfo) {
        room = JSON.parse(window.PureGameHost.getInfo());
        readRoomAt = time;
      }
      if (window.PureGameHost?.snapshot) snapshot = JSON.parse(window.PureGameHost.snapshot());
    } catch { /* The host can be unavailable while its room is restarting. */ }
    const pads = [...hostPads(snapshot), ...browserPads()];
    const ids = pads.map(p => p.id);
    const currentDevices = new Set(['keyboard', ...ids]);
    const modeChanged = twoPlayer !== previousMode;
    if (modeChanged || inMatch === false) matchStarted = false;
    const lostSeat = seats.some(id => id && previousDevices.has(id) && !currentDevices.has(id));
    if (!matchStarted) {
      // Before tip-off, two paired pads always map 1 to home and 2 to away.
      seats = twoPlayer && ids.length < 2 ? [null, ids[0]] : [ids[0], twoPlayer ? ids[1] : null];
    } else {
      // Preserve each remaining player's side throughout a match and its pauses.
      const available = ids.filter(id => !seats.includes(id));
      const order = twoPlayer ? [1, 0] : [0];
      for (const seat of order) {
        if (!currentDevices.has(seats[seat]) && available.length) seats[seat] = available.shift();
      }
    }
    matchStarted ||= playing;
    const labels = seats.map(id => pads.find(pad => pad.id === id)?.label);
    const seatLabels = [labels[0] ? '键盘＋' + labels[0] : '键盘', twoPlayer ? labels[1] || '等待手柄' : '电脑'];
    const reset = interrupted || !focused || document.hidden;
    const menu = Object.fromEntries(menuKeys.map(key => [key, false]));
    const states = new Map();
    let changedSeat = false;
    const keyboardDevice = { id: 'keyboard', buttons: local, axes: directions(local) };
    for (const device of [keyboardDevice, ...pads]) {
      const { state, menu: edges, changed } = readDevice(device, playing, time, reset);
      states.set(device.id, state);
      if (seats.includes(device.id) && changed) changedSeat = true;
      for (const key of menuKeys) menu[key] ||= edges[key];
    }
    const lost = playing && (lostSeat || changedSeat || interrupted || !focused || document.hidden);
    const current = [merge(states.get('keyboard'), states.get(seats[0])), merge(states.get(seats[1]))];
    const players = current.map((now, i) => playerFrame(now, modeChanged || lost || !previousPlay ? {} : previous[i], playing && !lost));
    roomView(room, Array.isArray(snapshot.players) ? snapshot.players : [], playing, seats);
    previousDevices = currentDevices;
    previousMode = twoPlayer;
    previousPlay = playing;
    previous = current;
    interrupted = false;
    return { players, menu, lost, seatLabels, canTwoPlayer: twoPlayer ? !!labels[1] : ids.length > 0 };
  } };
}
