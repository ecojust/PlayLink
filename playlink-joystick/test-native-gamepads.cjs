const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const code = fs.readFileSync(__dirname + '/playlink-gamepad.js', 'utf8');

function game({locked = false, search = ''} = {}) {
  const window = new EventTarget();
  window.parent = {postMessage() {}};
  const document = Object.assign(new EventTarget(), {hidden: false});
  const pads = [{id: 'raw nonstandard', index: 0, mapping: '', connected: true, axes: [-.9], buttons: []}];
  let reads = 0;
  const original = function() { assert.equal(this, navigator); reads++; return pads; };
  const navigator = {};
  Object.defineProperty(navigator, 'getGamepads', {value: original, configurable: !locked, writable: !locked});
  vm.runInNewContext(code, {window, document, navigator, URLSearchParams, location: {search}});
  window.PlayLinkGamepad.subscribeHost();
  let revision = 0;
  const send = (players, extra = {}, origin = 'tauri://localhost') => window.dispatchEvent(Object.assign(new Event('message'), {
    source: window.parent, origin, data: {type: 'puretv:controller-state', state: {revision: revision++, players, ...extra}},
  }));
  return {window, document, navigator, original, pads, send, api: window.PlayLinkGamepad, reads: () => reads};
}
const physical = {id: 1, controllerId: 'system-0', transport: 'gamepad', connected: true, buttons: {},
  gamepad: {id: 'calibrated', index: 0, mapping: 'standard', connected: true, axes: [.25, -.35, .6, -.8],
    buttons: [{pressed: true, value: .75}]}};

test('native API remains untouched standalone, then reads managed analog without recursive sampling', () => {
  const g = game();
  assert.equal(g.navigator.getGamepads, g.original);
  assert.equal(g.api.getGamepads()[0], g.pads[0]);
  g.send([physical], {systemGamepads: true}, 'https://untrusted.example');
  assert.equal(g.navigator.getGamepads, g.original);
  g.send([physical], {systemGamepads: true});
  assert.notEqual(g.navigator.getGamepads, g.original);
  const before = g.reads();
  for (let i = 0; i < 20; i++) {
    const pad = g.navigator.getGamepads()[0];
    assert.equal(pad.id, 'calibrated');
    assert.deepEqual(Array.from(pad.axes), [.25, -.35, .6, -.8]);
    assert.equal(pad.buttons[0].value, .75);
  }
  assert.equal(g.reads(), before);
  g.window.dispatchEvent(new Event('blur'));
  assert.equal(g.navigator.getGamepads()[0].axes[0], 0);
  assert.equal(g.navigator.getGamepads()[0].buttons[0].value, 0);
  g.send([], {systemGamepads: true});
  assert.equal(g.navigator.getGamepads().length, 0);
  g.send([]); // Legacy/unmanaged host: wrapper delegates to original bound API.
  assert.equal(g.navigator.getGamepads()[0], g.pads[0]);
});

test('snapshot-only port owns physical input and prevents duplicate raw menu activation', () => {
  const g = game();
  const read = g.api.createSystemReader({exclusive: true});
  g.send([physical], {systemGamepads: true});
  assert.equal(g.navigator.getGamepads().length, 0);
  assert.equal(read(new Set([1]), true).length, 0);
  assert.equal(g.api.getGamepads()[0].id, 'calibrated');
  g.send([]);
  g.pads[0].mapping = 'standard';
  assert.equal(read(new Set(), true).length, 1);
  assert.equal(g.navigator.getGamepads()[0], g.pads[0]);
});

test('locked browser APIs cannot break managed SDK input', () => {
  const g = game({locked: true});
  assert.doesNotThrow(() => g.send([physical], {systemGamepads: true}));
  assert.equal(g.api.getGamepads()[0].id, 'calibrated');
  assert.equal(g.navigator.getGamepads, g.original);
});

test('hybrid menu filtering preserves shoulder buttons and analog trigger travel', () => {
  const g = game(), reader = g.api.createMenuReader();
  const player = structuredClone(physical);
  player.gamepad.buttons = Array.from({length: 17}, () => ({pressed: false, value: 0}));
  for (const index of [0, 4, 5]) player.gamepad.buttons[index] = {pressed: true, value: 1};
  player.gamepad.buttons[6] = {pressed: false, value: .42};
  player.gamepad.buttons[7] = {pressed: true, value: .63};
  g.send([player], {systemGamepads: true});
  const frame = reader.sample({buttons: {}, pressed: {}}, true);
  assert.equal(frame.pressed.A, true);
  const pad = reader.filterGamepad(g.api.getGamepads()[0]);
  assert.equal(pad.buttons[0].pressed, false);
  assert.equal(pad.buttons[4].pressed, true);
  assert.equal(pad.buttons[5].pressed, true);
  assert.equal(pad.buttons[6].value, .42);
  assert.equal(pad.buttons[7].value, .63);
});


test('sensitivity shapes analog input once without changing menu thresholds, buttons or source samples', () => {
  const g = game({search: '?playlinkMoveSensitivity=.5&playlinkAimSensitivity=2'});
  g.pads[0] = {id: 'standard', index: 0, connected: true, mapping: 'standard', axes: [.6, 0, .25, 0], buttons: []};
  const raw = g.pads[0];
  const pad = g.navigator.getGamepads()[0];
  assert.deepEqual(Array.from(pad.axes), [.36, 0, .5, 0]);
  assert.equal(pad.buttons, raw.buttons);
  assert.deepEqual(raw.axes, [.6, 0, .25, 0]);
  const reader = g.api.createMenuReader();
  assert.equal(reader.sample({buttons: {}, pressed: {}}, true).pressed.RIGHT, true);
  g.send([physical], {systemGamepads: true});
  assert.equal(g.api.getGamepads()[0].axes[0], .25 * Math.hypot(.25, -.35));
  assert.equal(g.api.getGamepads()[0].axes[2], .6);
  assert.equal(g.navigator.getGamepads()[0].axes[2], .6);
});

test('sensitivity bounds invalid settings and preserves default input identity', () => {
  const g = game({search: '?playlinkMoveSensitivity=NaN&playlinkAimSensitivity=Infinity'});
  assert.equal(g.api.getSensitivity().move, 1);
  assert.equal(g.api.getSensitivity().aim, 1);
  assert.equal(g.api.getGamepads()[0], g.pads[0]);
});


test('radial sensitivity preserves diagonal aim direction, neutral and full travel', () => {
  const g = game({search:'?playlinkAimSensitivity=.5'});
  g.pads[0].axes = [0,0,.3,.4];
  const axes = g.api.getGamepads()[0].axes;
  assert.equal(axes[2], .15);
  assert.equal(axes[3], .2);
  g.pads[0].axes = [0,0,1,1];
  assert.deepEqual(Array.from(g.api.getGamepads()[0].axes),[0,0,1,1]);
  g.pads[0].axes = [0,0,0,0];
  assert.deepEqual(Array.from(g.api.getGamepads()[0].axes),[0,0,0,0]);
});


test('high sensitivity does not amplify idle-stick noise into camera motion', () => {
  const g = game({search:'?playlinkAimSensitivity=2'});
  g.pads[0].axes = [0,0,.04,-.03];
  assert.deepEqual(Array.from(g.api.getGamepads()[0].axes),[0,0,0,0]);
});
