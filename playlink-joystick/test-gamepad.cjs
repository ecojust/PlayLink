// Exercise the game-side public API with the same snapshot format as both native hosts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, 'playlink-gamepad.js'), 'utf8');

function openGame(search = '', embedded = false) {
  const events = [], rosters = [], statuses = [], sockets = [], signals = [];
  let pads = [], nextFrame;
  const document = Object.assign(new EventTarget(), {hidden: false, hasFocus: () => true});
  const window = new EventTarget();
  window.parent = embedded ? {postMessage: (...args) => signals.push(args)} : window;
  class WebSocket {
    constructor() { sockets.push(this); }
    close() { this.closed = true; }
  }
  vm.runInNewContext(code, {
    window, location: {search}, document, URL, URLSearchParams, WebSocket,
    navigator: {getGamepads: () => pads},
    requestAnimationFrame: callback => { nextFrame = callback; return 1; },
    cancelAnimationFrame: () => { nextFrame = null; },
  });
  const controller = window.PlayLinkGamepad.connect({
    onInput: event => events.push([event.id, event.key, event.pressed, event.count]),
    onPlayers: list => rosters.push(Array.from(list, p => [p.id, p.controllerId, p.transport])),
    onStatus: s => statuses.push(s),
  });
  return {window, document, sockets, signals, statuses, rosters, events, controller, send(revision, players, extra = {}) {
    sockets.at(-1).onmessage({data: JSON.stringify({
      type: 'puretv:controller-state', state: {revision, players, ...extra},
    })});
  }, poll(devices) { pads = devices; nextFrame(); }};
}

const address = '?puretvSocket=ws://127.0.0.1:35555/controller/test';
const seat = (id, buttons = {}, buttonCounters = {}, extra = {}) => ({
  id, buttons, buttonCounters, controllerId: 'guest-' + id, transport: 'wifi', session: '1',
  cancelSeq: 1, connected: true, inputActive: true, ...extra,
});

test('host seats baseline old presses, deliver short taps and release cancelled keys independently', () => {
  const game = openGame(address);
  game.send(10, [seat(1, {A: true}, {A: 2})]);
  game.send(11, [seat(1, {}, {A: 2}), seat(2)]);
  assert.deepEqual(game.events, []);
  game.send(12, [seat(1, {}, {A: 5}), seat(2, {LEFT: true}, {LEFT: 1})]);
  assert.deepEqual(game.events, [[1, 'A', true, 3], [1, 'A', false, 0], [2, 'LEFT', true, 1]]);
  game.send(11, []);
  assert.equal(game.events.length, 3);
  game.send(13, [seat(1, {}, {A: 5})]);
  assert.deepEqual(game.events.at(-1), [2, 'LEFT', false, 0]);
  assert.deepEqual(game.rosters.at(-1), [[1, 'guest-1', 'wifi']]);
  game.send(14, [seat(1, {A: true}, {A: 6})]);
  game.send(15, [seat(1, {A: true}, {A: 10}, {session: '2', cancelSeq: 2})]);
  assert.deepEqual(game.events.slice(-2), [[1, 'A', true, 1], [1, 'A', false, 0]]);
  game.send(16, [seat(1, {A: true}, {A: 10}, {session: '2', cancelSeq: 2})]);
  assert.equal(game.events.length, 6);
  game.sockets[0].onclose();
  assert.deepEqual(game.rosters.at(-1), []);
  assert.equal(game.statuses.at(-1), 'closed');
});

test('focus loss releases held actions, blocks until release and detaches on close', () => {
  const game = openGame(address);
  game.send(0, []);
  game.send(1, [seat(1, {B: true}, {B: 1})]);
  game.window.dispatchEvent(new Event('blur'));
  game.send(2, [seat(1, {B: true}, {B: 1, X: 2})]);
  game.window.dispatchEvent(new Event('focus'));
  game.send(3, [seat(1, {B: true}, {B: 1, X: 2})]);
  assert.deepEqual(game.events, [[1, 'B', true, 1], [1, 'B', false, 0]]);
  game.send(4, [seat(1, {}, {B: 1, X: 2})]);
  game.send(5, [seat(1, {B: true}, {B: 2, X: 2})]);
  game.controller.close();
  game.controller.close();
  game.window.dispatchEvent(new Event('pageshow'));
  assert.equal(game.sockets.length, 1);
  assert.equal(game.sockets[0].closed, true);
  assert.deepEqual(game.events.slice(-2), [[1, 'B', true, 1], [1, 'B', false, 0]]);
});

test('USB buttons and left stick use nine-key input and release when unplugged', () => {
  const game = openGame();
  const buttons = Array.from({length: 16}, () => ({pressed: false}));
  const pad = {mapping: 'standard', connected: true, index: 2, id: 'USB Pad', buttons, axes: [0, 0]};
  game.poll([pad]);
  buttons[0].pressed = true;
  pad.axes[1] = -1;
  game.poll([pad]);
  game.poll([pad]);
  game.poll([]);
  assert.deepEqual(game.events, [
    [1, 'UP', true, 1], [1, 'A', true, 1], [1, 'UP', false, 0], [1, 'A', false, 0],
  ]);
  assert.deepEqual(game.rosters.at(-1), []);
});

test('frame checks source and origin before accepting manager input', () => {
  const game = openGame('', true);
  assert.equal(game.signals[0][0].type, 'puretv:game-ready');
  function message(source, origin, revision, players) {
    game.window.dispatchEvent(Object.assign(new Event('message'), {source, origin,
      data: {type: 'puretv:controller-state', state: {revision, players}},
    }));
  }
  const parent = game.window.parent;
  message(parent, 'tauri://localhost', 0, []);
  message(parent, 'https://example.org', 1, [seat(1, {X: true}, {X: 1})]);
  message({}, 'tauri://localhost', 1, [seat(1, {X: true}, {X: 1})]);
  assert.deepEqual(game.events, []);
  message(parent, 'tauri://localhost', 1, [seat(1, {X: true}, {X: 1})]);
  assert.deepEqual(game.events, [[1, 'X', true, 1]]);
});

test('both importable example directories bundle the canonical SDK', () => {
  for (const game of ['button-race', 'snake']) {
    const copy = path.join(__dirname, '..', 'desktop', 'docs', 'examples', game, 'playlink-gamepad.js');
    assert.equal(fs.readFileSync(copy, 'utf8'), code);
  }
});

function loadSaveApi(localStorage) {
  const window = {localStorage};
  vm.runInNewContext(code, {window});
  assert.equal(window.PureTVGamepad, window.PlayLinkGamepad);
  return window.PlayLinkGamepad;
}

test('saves survive reopening independently of controller setup, game ID and slot', () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const game = loadSaveApi(storage);
  assert.equal(game.readSave('snake', 'slot:1'), null);
  assert.equal(game.writeSave('snake', 'slot:1', {score: 20}), true);
  assert.equal(game.writeSave('snake:slot', '1', 0), true);
  assert.equal(game.writeSave('snake', 'slot:2', false), true);
  const reopened = loadSaveApi(storage);
  assert.equal(reopened.readSave('snake', 'slot:1').score, 20);
  assert.equal(reopened.readSave('snake:slot', '1'), 0);
  assert.equal(reopened.readSave('snake', 'slot:2'), false);
  assert.equal(reopened.writeSave('snake', 'slot:1', {score: 50}), true);
  assert.equal(game.readSave('snake', 'slot:1').score, 50);
});

test('failed saves preserve the previous value, and unavailable or corrupt saves can be handled', () => {
  let stored = '1';
  const game = loadSaveApi({
    getItem: () => stored,
    setItem() { throw Error('Quota exceeded'); },
  });
  const circular = {};
  circular.self = circular;
  assert.equal(game.writeSave('snake', 'auto', circular), false);
  assert.equal(game.writeSave('snake', 'auto', undefined), false);
  assert.equal(game.writeSave('snake', 'auto', 2), false);
  assert.equal(game.readSave('snake', 'auto'), 1);
  assert.equal(game.readSave('', 'auto'), null);
  assert.equal(game.readSave('snake', undefined), null);
  stored = '{';
  assert.equal(game.readSave('snake', 'auto'), null);
  const disabled = loadSaveApi(undefined);
  assert.equal(disabled.writeSave('snake', 'auto', 2), false);
  assert.equal(disabled.readSave('snake', 'auto'), null);
});

test('Android Game Kit shares consuming snapshots with legacy games and SDK subscribers', () => {
  let players = [], frame, reads = 0;
  const published = [], events = [], rosters = [];
  const window = new EventTarget();
  window.parent = window;
  const document = Object.assign(new EventTarget(), {hidden: false});
  const neutral = {id: 1, connected: true, cancelSeq: 0, x: .31, y: -.15, aimX: -.29, aimY: .9};
  window.PureGameHost = {
    getInfo: () => 'room', publish: text => published.push(text), exit: () => published.push('exit'),
    snapshot() { reads++; return JSON.stringify({connections: players.filter(p => p.connected).length, players}); },
  };
  vm.runInNewContext(code, {window, document, location: {search: ''}, URLSearchParams, navigator: {},
    requestAnimationFrame: callback => { frame = callback; return 1; }, cancelAnimationFrame: () => { frame = null; }});
  const legacy = window.PureGameHost, read = () => JSON.parse(legacy.snapshot()).players[0];
  assert.equal(reads, 0);
  players = [{...neutral, a: true}];
  const subscription = window.PlayLinkGamepad.connect({
    onPlayers: rows => rosters.push(Array.from(rows, p => [p.id, p.transport])),
    onInput: event => events.push([event.key, event.pressed]),
  });
  assert.deepEqual(events, []); // Already held when the SDK attached.
  assert.deepEqual(rosters.at(-1), [[1, 'phone']]);
  assert.equal(read().a, true);
  players = [neutral]; frame();
  players = [{...neutral, x: -.84, buttonX: true}];
  const active = read(); // Original game samples before the SDK poll.
  assert.deepEqual([active.x, active.y, active.aimX, active.aimY], [-.84, -.15, -.29, .9]);
  assert.deepEqual(events, [['LEFT', true], ['X', true]]);
  players = [neutral]; frame();
  players = [{...neutral, start: true, select: true}]; frame();
  players = [neutral]; frame();
  const pulse = read(); // Subscriber sampled the whole tap between two game frames.
  assert.equal(pulse.start, true); assert.equal(pulse.select, true);
  assert.equal(pulse.buttons.START, true); assert.equal(read().buttons.START, false);
  assert.deepEqual(events.slice(-4), [['LEFT', false], ['X', false], ['START', true], ['START', false]]);

  const wifi = {...seat(1), x: 0, y: 0};
  players = [wifi]; frame();
  players = [{...wifi, x: 1, a: true, buttons: {RIGHT: true, X: true}}]; frame();
  players = [wifi]; frame();
  const moved = read();
  assert.equal(moved.x, 1); assert.equal(moved.a, true); assert.equal(moved.buttons.X, true);
  assert.equal(read().x, 0);
  players = [{...wifi, b: true, buttons: {B: true}}]; frame();
  players = [{...wifi, cancelSeq: 2}]; frame();
  assert.equal(read().buttons.B, undefined);
  players = []; frame();
  assert.deepEqual(rosters.at(-1), []);
  assert.equal(legacy.getInfo(), 'room'); legacy.publish('hi'); legacy.exit();
  assert.deepEqual(published, ['hi', 'exit']);
  subscription.close(); assert.equal(frame, null);
});


const physical = (id = 1, extra = {}) => seat(id, {}, {}, {
  transport: 'gamepad', controllerId: 'physical-2',
  gamepad: {id: 'Mapped controller', index: 2, mapping: 'standard', connected: true,
    axes: [.37, -.18, .72, -.44],
    buttons: Array.from({length: 17}, (_, index) => ({pressed: index === 7, value: index === 7 ? .61 : 0}))},
  ...extra,
});

test('managed physical input uses one host seat and preserves normalized analog samples', () => {
  const game = openGame(address);
  const native = {mapping: 'standard', connected: true, index: 2, id: 'Native controller',
    buttons: Array.from({length: 16}, () => ({pressed: false})), axes: [0, 0]};
  game.poll([native]);
  assert.deepEqual(game.rosters.at(-1), [[1, 'Native controller', 'gamepad']]);
  game.send(0, [physical(), seat(2)], {systemGamepads: true});
  game.poll([native]);
  assert.deepEqual(game.rosters.at(-1), [[1, 'physical-2', 'gamepad'], [2, 'guest-2', 'wifi']]);
  game.send(1, [physical(1, {buttons: {A: true}, buttonCounters: {A: 1}}), seat(2)], {systemGamepads: true});
  game.poll([native]);
  assert.deepEqual(game.events, [[1, 'A', true, 1]]);
  const api = game.window.PlayLinkGamepad;
  const pads = api.getGamepads();
  assert.deepEqual(Array.from(pads, p => p?.id ?? null), [null, null, 'Mapped controller']);
  assert.deepEqual(Array.from(pads[2].axes), [.37, -.18, .72, -.44]);
  assert.equal(pads[2].buttons[7].value, .61);
  assert.equal(pads[2].buttons.length, 17);
  pads[2].axes[0] = 1;
  pads[2].buttons[7].value = 1;
  assert.equal(api.getGamepads()[2].axes[0], .37);
  assert.equal(api.getGamepads()[2].buttons[7].value, .61);
  assert.equal(api.createSystemReader()(new Set([1, 2]), true).length, 0);
});

test('managed raw input clears on blur, host disable and disconnect without native fallback', () => {
  const game = openGame(address);
  const native = {mapping: 'standard', connected: true, index: 0, id: 'Native controller',
    buttons: [{pressed: true, value: 1}], axes: [1, 1]};
  game.poll([native]);
  game.send(0, [physical()], {systemGamepads: true});
  const api = game.window.PlayLinkGamepad;
  game.window.dispatchEvent(new Event('blur'));
  assert.deepEqual(Array.from(api.getGamepads()[2].axes), [0, 0, 0, 0]);
  assert.equal(api.getGamepads()[2].buttons[7].value, 0);
  assert.equal(api.getGamepads()[2].buttons[7].pressed, false);
  game.window.dispatchEvent(new Event('focus'));
  game.send(1, [physical(1, {inputActive: false})], {systemGamepads: true});
  assert.equal(api.getGamepads()[2].axes[0], 0);
  game.send(2, [physical()], {systemGamepads: true});
  assert.equal(api.getGamepads()[2].axes[0], .37);
  game.document.hidden = true;
  assert.equal(api.getGamepads()[2].axes[0], 0);
  game.document.hidden = false;
  game.sockets[0].onclose();
  game.poll([native]);
  assert.equal(api.getGamepads().length, 0);
  assert.deepEqual(game.rosters.at(-1), []);
});

test('empty authoritative snapshots suppress native devices; legacy host snapshots retain fallback', () => {
  const game = openGame(address);
  const native = {mapping: 'standard', connected: true, index: 0, id: 'Native controller',
    buttons: [], axes: [0, 0]};
  game.send(0, [], {systemGamepads: true});
  game.poll([native]);
  assert.deepEqual(game.rosters.at(-1), []);
  assert.equal(game.window.PlayLinkGamepad.getGamepads().length, 0);
  game.send(1, []);
  game.poll([native]);
  assert.deepEqual(game.rosters.at(-1), [[1, 'Native controller', 'gamepad']]);
  assert.equal(game.window.PlayLinkGamepad.getGamepads()[0], native);
});


test('managed raw samples honor trusted activity messages and reject forged or stale snapshots', () => {
  const game = openGame('', true);
  const api = game.window.PlayLinkGamepad;
  const send = (data, origin = 'tauri://localhost', source = game.window.parent) =>
    game.window.dispatchEvent(Object.assign(new Event('message'), {source, origin, data}));
  const state = {revision: 4, systemGamepads: true, players: [physical()]};
  send({type: 'puretv:controller-state', state}, 'https://untrusted.example');
  assert.equal(api.getGamepads().length, 0);
  send({type: 'puretv:controller-state', state});
  assert.equal(api.getGamepads()[2].axes[0], .37);
  send({type: 'puretv:controller-state', state: {...state, revision: 3, players: []}});
  assert.equal(api.getGamepads()[2].axes[0], .37);
  send({type: 'puretv:game-activity', active: false}, 'https://untrusted.example');
  assert.equal(api.getGamepads()[2].axes[0], .37);
  send({type: 'puretv:game-activity', active: false});
  assert.equal(api.getGamepads()[2].axes[0], 0);
  send({type: 'puretv:game-activity', active: true});
  assert.equal(api.getGamepads()[2].axes[0], .37);
  game.window.dispatchEvent(new Event('blur'));
  assert.equal(api.getGamepads()[2].axes[0], 0);
});
