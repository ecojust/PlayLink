const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sdk = read('playlink-joystick/playlink-gamepad.js');
const kart = read('game-library/web/kart-royale/kart-royale.js');
const tanks = read('game-library/web/claude-of-tanks/claude-of-tanks.js');
const section = (source, first, next) => {
  const begin = source.indexOf(first), end = source.indexOf(next, begin);
  assert.ok(begin >= 0 && end > begin, first);
  return source.slice(begin, end);
};
function harness() {
  const window = new EventTarget(), document = Object.assign(new EventTarget(), {hidden: false, activeElement: null});
  window.parent = {postMessage() {}};
  let now = 0, frame = {buttons: {}, pressed: {}, cancelled: false, connected: false};
  const sandbox = {window, document, navigator: {getGamepads: () => []}, performance: {now: () => now}, URLSearchParams,
    location: {search: ''}, getComputedStyle: () => ({visibility: 'visible'}),
    createController: () => ({poll: () => frame, peek: () => frame, setPlaying() {}})};
  sandbox.MY = sandbox.createController;
  const context = vm.createContext(sandbox);
  vm.runInContext(sdk, context);
  const api = window.PlayLinkGamepad;
  api.subscribeHost();
  let revision = 0;
  function send(buttons = [], axes = [.27, -.15, .6, -.4]) {
    now += 20;
    const gamepad = {id: 'calibrated nonstandard pad', index: 0, mapping: 'standard', connected: true, axes,
      buttons: Array.from({length: 17}, (_, index) => ({pressed: buttons.includes(index), value: buttons.includes(index) ? 1 : 0}))};
    window.dispatchEvent(Object.assign(new Event('message'), {source: window.parent, origin: 'tauri://localhost',
      data: {type: 'puretv:controller-state', state: {revision: revision++, systemGamepads: true,
        players: [{id: 1, transport: 'gamepad', connected: true, controllerId: 'system-0', buttons: {}, gamepad}]}}}));
  }
  function element(name, click = () => {}) {
    return {textContent: name, disabled: false, style: {}, focus() {document.activeElement = this;}, scrollIntoView() {},
      click, matches: selector => selector.includes(name), getBoundingClientRect: () => ({width: 100, height: 40}), getClientRects: () => [1]};
  }
  return {sandbox, context, api, send, element, window, document, wifi(buttons) {frame = {...frame, buttons, pressed: buttons, connected: true};}};
}

test('Kart Royale actual menu adapter reads managed pad without raw browser events and preserves analog gameplay', () => {
  const g = harness();
  let clicks = 0;
  const first = g.element('playlink-start', () => {clicks++; ctx.race.state = 2; menu = null;});
  const second = g.element('options');
  let menu = {querySelectorAll: () => [first, second], contains: el => [first, second].includes(el),
    matches: selector => selector === '.kr-s-title', querySelector: () => first};
  Object.assign(g.document, {body: {append() {}}, documentElement: {dataset: {}}, createElement: () => ({}),
    querySelector: selector => selector === '.kr-screen.on' ? menu : null});
  const input = {setTV(frame) {this.frame = frame;}, cancelTV() {}};
  const ctx = {race: {state: 0, setPaused() {this.state = 5;}}};
  vm.runInContext(section(kart, 'function installTV(ctx, input)', 'var init_tv_input'), g.context);
  const adapter = g.sandbox.installTV(ctx, input);
  g.send(); adapter.poll(0);
  g.send([13]); adapter.poll(100);
  assert.equal(g.document.activeElement, second);
  g.send(); adapter.poll(200);
  g.send([12]); adapter.poll(300);
  assert.equal(g.document.activeElement, first);
  g.send([0]); adapter.poll(400);
  assert.equal(clicks, 1);
  adapter.poll(500);
  assert.equal(clicks, 1, 'held confirm must not activate twice');
  assert.equal(input.frame.buttons.A, undefined, 'physical menu state never enters digital driving map');
  const pad = input.menuGamepadReader.filterGamepad(g.api.getGamepads()[0]);
  assert.equal(pad.axes[0], .27);
  assert.equal(pad.axes[2], .6);
  assert.equal(pad.buttons[0].pressed, false, 'held confirm is rearmed before driving actions');
  g.send(); adapter.poll(600);
  g.send([0]); adapter.poll(700);
  assert.equal(input.menuGamepadReader.filterGamepad(g.api.getGamepads()[0]).buttons[0].pressed, true);
});

test('Claude of Tanks actual garage and pause menus accept normalized input once, retaining host input', () => {
  const g = harness();
  let clicks = 0, opened = false;
  const game = {phase: 'garage', player: {state: {}}, timeS: 0};
  const battle = g.element('cot-battle', () => {clicks++; game.phase = 'battle';});
  const other = g.element('options');
  Object.assign(g.document, {querySelector: () => battle, querySelectorAll: () => [other, battle]});
  const input = {releaseVirtual() {}, pressVirtual() {}, setVirtualMove() {}, addVirtualAim() {}, tapVirtual() {}};
  const settings = {root: g.document, isOpen: () => opened, open() {opened = true;}, close() {opened = false;}};
  g.window.__GAME_READY = true;
  vm.runInContext(section(tanks, 'function kY(', 'jE();RE();H0();function SY'), g.context);
  const update = g.sandbox.kY({game, input, settings, renderer: {getContext: () => ({getParameter() {}})},
    boot: {gated: false}, battleLoad: {covering: false}});
  g.send(); update(.02);
  g.send([13]); update(.02);
  assert.equal(g.document.activeElement, other);
  g.send(); update(.02);
  g.send([13]); update(.02);
  assert.equal(g.document.activeElement, battle);
  g.send([0]); update(.02);
  assert.equal(clicks, 1);
  assert.equal(input.menuGamepadReader.filterGamepad(g.api.getGamepads()[0]).buttons[0].pressed, false);
  g.send(); update(.02);
  opened = true;
  g.send([9]); update(.02);
  assert.equal(opened, false);
  update(.02);
  assert.equal(opened, false, 'held START does not reopen pause');
  assert.equal(input.menuGamepadReader.filterGamepad(g.api.getGamepads()[0]).buttons[9].pressed, false);
  game.phase = 'garage'; g.send(); update(.02);
  g.wifi({START: true}); update(.02);
  assert.equal(clicks, 2, 'existing Wi-Fi menu path remains usable');
});

test('Claude native core polls already-connected managed pad and retains both analog sticks', () => {
  const g = harness();
  const reader = g.api.createMenuReader();
  Object.assign(g.sandbox, {s0: false, U: {menuGamepadReader: reader}, n0: -1, Z: new Set(),
    q: {}, P: {}, f0: false, J: Array(17).fill(false), M: true, i: new Map([[0, 'fire']]),
    wy: value => value, j: () => {g.sandbox.fired++;}, fired: 0});
  vm.runInContext(section(tanks, 'function w0(){', 'let u0='), g.context);
  g.send([0]); reader.sample({buttons: {}, pressed: {}}, true);
  g.sandbox.w0();
  assert.equal(g.sandbox.fired, 0);
  assert.equal(g.sandbox.P.x, .27);
  assert.equal(g.sandbox.q.x, .6);
  g.send(); reader.sample({buttons: {}, pressed: {}}, false); g.sandbox.w0();
  g.send([0]); reader.sample({buttons: {}, pressed: {}}, false); g.sandbox.w0();
  assert.equal(g.sandbox.fired, 1);
});
