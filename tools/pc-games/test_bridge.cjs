const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const sdk = readFileSync(join(__dirname, '../../playlink-joystick/playlink-gamepad.js'), 'utf8');
const code = readFileSync(join(__dirname, 'pc-bridge.js'), 'utf8');

function desktop(family, gameId, pads = []) {
  const listeners = {};
  let stream;
  const sandbox = {
    navigator: {getGamepads: () => pads},
    playLinkPCConfig: {
      gameId, alias: family === 'legacy' ? 'TetrisHost' : null,
      gameKit: family === 'kit',
      info: { language: 'en', wifiController: {} }
    },
    document: { hidden: false, hasFocus: () => true, addEventListener() {} },
    addEventListener(name, fn) {
      const previous = listeners[name];
      listeners[name] = (...args) => { previous?.(...args); fn(...args); };
    },
    EventSource: class {
      constructor() { stream = this; }
      close() { this.closed = true; }
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(sdk, sandbox);
  vm.runInNewContext(code, sandbox);
  return {
    event: (revision, players, extra = {}) => stream.onmessage({data: JSON.stringify({revision, players, ...extra})}),
    gamepads: () => sandbox.PlayLinkGamepad.getGamepads(),
    nativeGamepads: () => sandbox.navigator.getGamepads(),
    snapshot: () => JSON.parse(sandbox.PureGameHost.snapshot()),
    info: () => JSON.parse(sandbox.PureGameHost.getInfo()),
    listeners,
    stream: () => stream,
  };
}

const player = (id, buttons = {}, counters = {}, session = 'first') => ({
  id, connected: true, controllerId: 'test-' + id, session, cancelSeq: 1,
  buttons, buttonCounters: counters,
});

test('legacy, Game Kit, and nine-button games preserve the signed host mappings', () => {
  for (const [family, expected] of [
    ['legacy', [true, false, true]], ['kit', [true, true, false]], ['standalone', [false, false, true]]
  ]) {
    const pc = desktop(family);
    pc.event(0, []);
    pc.event(1, [player(1, {X: true, Y: true}, {X: 1, Y: 1})]);
    const input = pc.snapshot().players[0];
    assert.deepEqual([input.a, input.b, input.select], expected);
    assert.equal(input.buttons.X, true);
    assert.equal(input.buttons.Y, true);
    assert.equal(pc.info().wifiController.connected, true);
  }
});

test('separate seats retain a short pulse and quarantine held input after focus loss', () => {
  const pc = desktop('legacy');
  pc.event(0, []);
  pc.event(1, [player(1), player(2)]);
  pc.event(2, [player(1, {}, {A: 1}), player(2, {RIGHT: true}, {RIGHT: 1})]);
  let [first, second] = pc.snapshot().players;
  assert.equal(first.a, true);
  assert.equal(second.a, false);
  assert.equal(second.x, 1);
  assert.equal(pc.snapshot().players[0].a, false);
  pc.listeners.blur();
  pc.listeners.focus();
  assert.equal(pc.snapshot().players[1].x, 0);
  pc.event(3, [player(1, {}, {A: 1}), player(2, {}, {RIGHT: 1})]);
  pc.event(4, [player(1, {}, {A: 1}), player(2, {RIGHT: true}, {RIGHT: 2})]);
  assert.equal(pc.snapshot().players[1].x, 1);
});

test('reloading an existing room baselines previous counts and closes the old event stream', () => {
  const pc = desktop('legacy');
  pc.event(92, [player(1, {START: true}, {A: 8, START: 5})]);
  const first = pc.snapshot().players[0];
  assert.equal(first.start, false);
  assert.equal(first.a, false);
  const previous = pc.stream();
  pc.listeners.pagehide();
  assert.equal(previous.closed, true);
  pc.listeners.pageshow();
  assert.notEqual(pc.stream(), previous);
  assert.equal(pc.snapshot().inputEnabled, true);
  pc.event(0, []);
  assert.equal(pc.snapshot().connections, 0);
  assert.equal(pc.info().wifiController.connected, false);
});

test('static pages accept controller snapshots only from the embedding Manager', () => {
  const messages = [], listeners = new Map();
  const parent = { postMessage: (data, origin) => messages.push([data.type, origin]) };
  const scorecards = new Map();
  const sandbox = {
    parent, playLinkPCConfig: { alias: 'TetrisHost' }, URLSearchParams,
    location: { pathname: '/PlayLink/games/tetris/tv.html', search: '?lang=en' },
    document: { hidden: false, hasFocus: () => true, addEventListener() {},
      documentElement: { dataset: {}, setAttribute() {} },
      getElementById: id => ({toggleAttribute: (name, shown) => scorecards.set(id, shown)}),
      createElement: () => ({}), head: { appendChild() {} } },
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: name => listeners.delete(name),
  };
  sandbox.window = sandbox;
  vm.runInNewContext(sdk, sandbox);
  vm.runInNewContext(readFileSync(join(__dirname, 'web-host.js'), 'utf8'), sandbox);
  vm.runInNewContext(code, sandbox);
  assert.equal(sandbox.playLinkPCConfig.info.language, 'zh');
  const origin = 'tauri://localhost';
  const event = (source, origin, revision, players) => listeners.get('message')({
    source, origin, data: { type: 'puretv:controller-state', state: { revision, players } }
  });
  assert.deepEqual(messages, [['puretv:game-ready', '*']]);
  event({}, origin, 1, [player(1)]);
  event(parent, 'https://untrusted.example', 1, [player(1)]);
  assert.equal(JSON.parse(sandbox.TetrisHost.snapshot()).revision, -1);
  event(parent, origin, 0, []);
  event(parent, origin, 1, [player(1, { RIGHT: true }, { RIGHT: 1 })]);
  assert.equal(JSON.parse(sandbox.TetrisHost.snapshot()).players[0].x, 1);
  sandbox.TetrisHost.publish(JSON.stringify({players: [{id: 1, joined: true}, {id: 2, joined: false}]}));
  assert.deepEqual([...scorecards], [['player-1', true], ['player-2', false]]);
  sandbox.TetrisHost.publish('null');
  assert.deepEqual([...scorecards], [['player-1', false], ['player-2', false]]);
  sandbox.TetrisHost.exit();
  assert.deepEqual(messages[1], ['puretv:game-exit', origin]);
  listeners.get('pagehide')();
  assert.equal(listeners.has('message'), false);
});

test('snapshot-only ports share independent system and host seats, suppressing old held buttons', () => {
  const buttons = Array.from({length: 16}, () => ({pressed: false}));
  const pads = [{index: 0, id: 'Bluetooth Pad', mapping: 'standard', connected: true, buttons, axes: [0, 0]}];
  const pc = desktop('legacy', 'tetris', pads);
  buttons[0].pressed = true;
  assert.equal(pc.snapshot().players[0].a, false);
  buttons[0].pressed = false;
  pc.snapshot();
  buttons[0].pressed = true;
  assert.equal(pc.snapshot().players[0].a, true);
  pc.event(1, [player(1)]);
  const reassigned = pc.snapshot().players;
  assert.deepEqual(reassigned.map(p => [p.id, p.controllerId, p.a]),
    [[1, 'test-1', false], [2, 'Bluetooth Pad', false]]);
  pads[0].axes[0] = 1;
  assert.equal(pc.snapshot().players[1].x, 1);
  pc.listeners.blur();
  pc.listeners.focus();
  assert.equal(pc.snapshot().players[1].x, 0);
  pads.pop();
  assert.equal(pc.snapshot().connections, 1);
});


test('client physical seats reach snapshot-only games once alongside Wi-Fi controllers', () => {
  const raw = {index: 0, id: 'Mapped pad', mapping: 'standard', connected: true,
    axes: [.25, -.35, .75, -.1], buttons: [{pressed: true, value: .8}]};
  const pc = desktop('legacy', 'tetris', [raw]);
  const physical = {...player(1), transport: 'gamepad', gamepad: raw};
  pc.event(0, [physical, {...player(2), transport: 'wifi'}], {systemGamepads: true});
  pc.event(1, [{...physical, buttons: {A: true}, buttonCounters: {A: 1}},
    {...player(2, {RIGHT: true}, {RIGHT: 1}), transport: 'wifi'}], {systemGamepads: true});
  const state = pc.snapshot();
  assert.equal(state.connections, 2);
  assert.deepEqual(state.players.map(p => [p.id, p.transport, p.a, p.x]),
    [[1, 'wifi', true, 0], [2, 'wifi', false, 1]]);
  assert.equal(pc.snapshot().players.length, 2);
  pc.event(2, [], {systemGamepads: true});
  assert.equal(pc.snapshot().connections, 0);
});

test('raw-input ports retain gamepad identity and analog controls instead of forcing digital steering', () => {
  const raw = {index: 1, id: 'Mapped pad', mapping: 'standard', connected: true,
    axes: [.25, -.35, .75, -.1], buttons: [{pressed: true, value: .8}]};
  const pc = desktop('standalone', 'horizon-drive', []);
  pc.event(0, [{...player(1), transport: 'gamepad', gamepad: raw}], {systemGamepads: true});
  assert.equal(pc.snapshot().players[0].transport, 'gamepad');
  assert.deepEqual(Array.from(pc.gamepads()[1].axes), raw.axes);
  assert.equal(pc.gamepads()[1].buttons[0].value, .8);
  pc.listeners.blur();
  assert.deepEqual(Array.from(pc.gamepads()[1].axes), [0, 0, 0, 0]);
  assert.equal(pc.gamepads()[1].buttons[0].value, 0);
  pc.stream().onerror();
  assert.equal(pc.gamepads().length, 0);
});


test('last-track driving and solder-and-rain cursor receive exclusive mapped host actions', () => {
  for (const gameId of ['last-track', 'solder-and-rain']) {
    const raw = {index: 0, id: 'Mapped pad', mapping: 'standard', connected: true,
      axes: [1, 0, 0, 0], buttons: [{pressed: true, value: 1}]};
    const pc = desktop('standalone', gameId, [raw]);
    const physical = {...player(1), transport: 'gamepad', gamepad: raw};
    pc.event(0, [physical], {systemGamepads: true});
    pc.event(1, [{...physical, buttons: {RIGHT: true, A: true}, buttonCounters: {RIGHT: 1, A: 1}}], {systemGamepads: true});
    const state = pc.snapshot();
    assert.equal(state.players.length, 1, gameId);
    assert.equal(state.players[0].transport, 'wifi', gameId);
    assert.equal(state.players[0].x, 1, gameId);
    assert.equal(state.players[0].a, true, gameId);
    assert.equal(pc.nativeGamepads().length, 0, gameId + ': no duplicate native menu click');
    assert.equal(pc.gamepads()[0].id, 'Mapped pad');
  }
});

test('snapshot shooters retain analog aim for local and managed pads and clear it on focus loss', () => {
  const raw = {id:'Dual stick', index:0, mapping:'standard', connected:true, axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  const pc = desktop('standalone', 'cf-transport-ship', [raw]);
  pc.snapshot();
  raw.axes[2] = .37; raw.axes[3] = -.24;
  assert.equal(pc.snapshot().players[0].aimX, .37);
  pc.listeners.blur();
  assert.equal(pc.snapshot().players[0].aimX, 0);
  pc.listeners.focus();
  assert.equal(pc.snapshot().players[0].aimX, 0, 'Held axis stays blocked after focus returns');
  raw.axes[2] = raw.axes[3] = 0; pc.snapshot();
  raw.axes[2] = .37;
  assert.equal(pc.snapshot().players[0].aimX, .37);
  pc.event(0, [{...player(1), transport:'gamepad', gamepad:raw}], {systemGamepads:true});
  assert.equal(pc.snapshot().players[0].aimX, .37);
  pc.event(1, [{...player(1), transport:'gamepad', inputActive:false, gamepad:raw}], {systemGamepads:true});
  assert.equal(pc.snapshot().players[0].aimX, 0);
});
