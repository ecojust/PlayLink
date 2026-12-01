// Exercise the game-side public API with the same snapshot format as both native hosts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, 'puretv-gamepad.js'), 'utf8');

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
  const controller = window.PureTVGamepad.connect({
    onInput: event => events.push([event.id, event.key, event.pressed, event.count]),
    onPlayers: list => rosters.push(Array.from(list, p => [p.id, p.controllerId, p.transport])),
    onStatus: s => statuses.push(s),
  });
  return {window, sockets, signals, statuses, rosters, events, controller, send(revision, players, extra = {}) {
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
    const copy = path.join(__dirname, '..', 'desktop', 'docs', 'examples', game, 'puretv-gamepad.js');
    assert.equal(fs.readFileSync(copy, 'utf8'), code);
  }
});
