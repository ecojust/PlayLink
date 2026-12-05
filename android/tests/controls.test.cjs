const {test} = require('node:test');
const assert = require('node:assert/strict');
const {create, directions} = require('../app/src/main/assets/controls.js');

test('simultaneous direction and action, independent pointers and diagonals', () => {
  const controls = create('test');
  controls.set('stick', directions(-.7, -.7));
  controls.set('finger-2', ['A']);
  controls.set('finger-3', ['A']);
  controls.remove('finger-2');
  const {buttons, buttonCounters} = controls.snapshot().players[0];
  assert.equal(buttons.UP, true);
  assert.equal(buttons.LEFT, true);
  assert.equal(buttons.A, true);
  assert.equal(buttonCounters.A, 1);
  controls.remove('finger-3');
  assert.equal(controls.snapshot().players[0].buttons.A, false);
  assert.deepEqual(directions(.1, -.1), []);
});

test('short presses remain counted even after release between game frames', () => {
  const controls = create('test');
  controls.set('tap', ['START']); controls.remove('tap');
  controls.set('tap', ['START']); controls.remove('tap');
  const player = controls.snapshot().players[0];
  assert.equal(player.buttons.START, false);
  assert.equal(player.buttonCounters.START, 2);
});

test('pause, touch cancellation and physical-controller takeover clear held input', () => {
  const controls = create('test');
  controls.set('finger', ['A', 'RIGHT']);
  controls.setActive(false);
  const paused = controls.snapshot();
  assert.equal(paused.inputEnabled, false);
  assert.ok(Object.values(paused.players[0].buttons).every(value => !value));
  controls.setActive(true);
  assert.ok(Object.values(controls.snapshot().players[0].buttons).every(value => !value));
  controls.set('finger', ['B']);
  controls.cancel();
  assert.ok(controls.snapshot().players[0].cancelSeq > paused.players[0].cancelSeq);
  controls.setConnected(false);
  assert.equal(controls.snapshot().connections, 0);
  assert.equal(controls.snapshot().players[0].connected, false);
  controls.setConnected(true);
  assert.ok(Object.values(controls.snapshot().players[0].buttons).every(value => !value));
});

test('snapshots are isolated from consumers and ignore unsupported keys', () => {
  const controls = create('test');
  controls.set('finger', ['A', 'SELECT', '__proto__']);
  const first = controls.snapshot();
  first.players[0].buttons.A = false;
  first.players[0].buttonCounters.A = 99;
  const second = controls.snapshot().players[0];
  assert.equal(second.buttons.A, true);
  assert.equal(second.buttonCounters.A, 1);
  assert.equal(Object.hasOwn(second.buttons, 'SELECT'), false);
});
