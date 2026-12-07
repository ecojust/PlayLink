import test from 'node:test';
import assert from 'node:assert/strict';
import { createGamepadSampler, createInput } from '../input.js';

function pad({ index = 0, id = 'Test controller', axes = [0, 0], held = [], connected = true } = {}) {
  return { index, id, mapping: 'standard', connected, axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 })) };
}

test('directional input repeats after delay and never bursts after a stalled frame', () => {
  const sampler = createGamepadSampler();
  const sample = (controller, time) => sampler.sample([controller], time).actions;
  assert.deepEqual(sample(pad(), 0), []);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 10), ['right']);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 359), []);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 360), ['right']);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 499), []);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 500), ['right']);
  assert.deepEqual(sample(pad({ axes: [0.7, 0] }), 15000), ['right']);
  assert.deepEqual(sample(pad({ axes: [-0.8, 0] }), 15001), ['left']);
});

test('D-pad and dominant stick axis navigate with a deadzone', () => {
  const sampler = createGamepadSampler();
  sampler.sample([pad()], 0);
  assert.deepEqual(sampler.sample([pad({ axes: [0.54, -0.54] })], 1).actions, []);
  assert.deepEqual(sampler.sample([pad({ axes: [0.6, -0.9] })], 2).actions, ['up']);
  assert.deepEqual(sampler.sample([pad({ held: [13], axes: [1, 0] })], 3).actions, ['down']);
});

test('confirm, back and shoulder buttons are edge-triggered', () => {
  const sampler = createGamepadSampler();
  sampler.sample([pad()], 0);
  assert.deepEqual(sampler.sample([pad({ held: [0, 4] })], 1).actions, ['confirm', 'previousTab']);
  assert.deepEqual(sampler.sample([pad({ held: [0, 4] })], 2000).actions, []);
  sampler.sample([pad()], 2001);
  assert.deepEqual(sampler.sample([pad({ held: [1, 5] })], 2002).actions, ['back', 'nextTab']);
});

test('new or reconnected controllers cannot activate held inputs', () => {
  const sampler = createGamepadSampler();
  const held = pad({ held: [0, 16], axes: [1, 0] });
  assert.deepEqual(sampler.sample([held], 0).actions, []);
  assert.deepEqual(sampler.sample([held], 4000).actions, []);
  sampler.sample([pad()], 4001);
  assert.deepEqual(sampler.sample([pad({ held: [0], axes: [1, 0] })], 4002).actions, ['confirm', 'right']);
  sampler.sample([], 5000);
  assert.deepEqual(sampler.sample([held], 6000).actions, []);
  sampler.reset();
  assert.deepEqual(sampler.sample([held], 7000).actions, []);
});

test('Home and Select+Start take priority over simultaneous menu input', () => {
  const sampler = createGamepadSampler();
  sampler.sample([pad()], 0);
  assert.deepEqual(sampler.sample([pad({ held: [0, 16, 15] })], 1).actions, ['home']);
  assert.deepEqual(sampler.sample([pad({ held: [16] })], 1000).actions, []);
  sampler.sample([pad()], 1001);
  assert.deepEqual(sampler.sample([pad({ held: [8, 9] })], 1002).actions, ['home']);
});

test('sparse pads, disconnects and identity changes are handled independently', () => {
  const sampler = createGamepadSampler();
  const first = sampler.sample([null, pad({ index: 1 }), pad({ index: 2, connected: false })], 0);
  assert.deepEqual(first.connections, [{ index: 1, id: 'Test controller', mapping: 'standard' }]);
  assert.deepEqual(sampler.sample([null, pad({ index: 1, held: [0] })], 1).actions, ['confirm']);
  assert.deepEqual(sampler.sample([null, pad({ index: 1, id: 'Replacement', held: [0] })], 2).actions, []);
  assert.deepEqual(sampler.sample(null, 3), { actions: [], connections: [] });
});

test('nonstandard controllers are reported without guessing their button layout', () => {
  const sampler = createGamepadSampler();
  const controller = { ...pad(), mapping: '' };
  const first = sampler.sample([controller], 0);
  assert.deepEqual(first.connections, [{ index: 0, id: 'Test controller', mapping: '' }]);
  const held = { ...pad({ held: [0, 16], axes: [1, 0] }), mapping: '' };
  assert.deepEqual(sampler.sample([held], 1).actions, []);
  assert.deepEqual(sampler.sample([held], 1000).actions, []);
});

test('browser adapter preserves text entry and Tab, resets on focus loss, and disposes', () => {
  const original = Object.fromEntries(['window', 'document', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const listeners = new Map();
  let nextFrame;
  let focused = true;
  let pads = [];
  let blocked = false;
  const actions = [];
  const modes = [];
  const connections = [];
  const fakeWindow = {
    addEventListener: (type, handler) => listeners.set(type, handler),
    removeEventListener: type => listeners.delete(type),
    requestAnimationFrame: handler => { nextFrame = handler; return 1; },
    cancelAnimationFrame: () => { nextFrame = null; },
  };
  const fakeDocument = { hidden: false, hasFocus: () => focused,
    addEventListener: fakeWindow.addEventListener, removeEventListener: fakeWindow.removeEventListener };
  Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads() { if (blocked) throw new Error('Blocked'); return pads; } }, configurable: true });
  let dispose;
  try {
    dispose = createInput({ onAction: action => actions.push(action), onMode: mode => modes.push(mode), onConnection: list => connections.push(list) });
    const key = (key, options = {}) => {
      let prevented = false;
      listeners.get('keydown')({ key, preventDefault() { prevented = true; }, ...options });
      return prevented;
    };
    const typing = { target: { closest: () => ({}) } };
    assert.equal(key('Tab'), false);
    assert.equal(key('ArrowLeft', typing), false);
    assert.equal(key('Enter', typing), false);
    assert.equal(key('Escape', typing), true);
    assert.equal(key('Escape', { shiftKey: true }), true);
    assert.equal(key('Enter', { repeat: true }), true);
    assert.equal(key('ArrowDown'), true);
    assert.deepEqual(actions, ['back', 'home', 'down']);
    assert.deepEqual(modes, ['keyboard', 'keyboard', 'keyboard']);
    nextFrame(0);
    assert.deepEqual(connections, [[]]);
    pads = [pad()]; nextFrame(1);
    pads = [pad({ held: [0] })]; nextFrame(2);
    assert.equal(actions.at(-1), 'confirm');
    const count = actions.length;
    focused = false; listeners.get('blur')(); nextFrame(3);
    focused = true; nextFrame(4);
    assert.equal(actions.length, count);
    pads = [pad()]; nextFrame(5);
    listeners.get('blur')(); // A focused iframe blurs its parent, not the document.
    pads = [pad({ held: [16] })]; nextFrame(6);
    assert.equal(actions.at(-1), 'home');
    fakeDocument.hidden = true; listeners.get('visibilitychange')(); nextFrame(7);
    pads = [pad({ held: [0] })]; nextFrame(8);
    fakeDocument.hidden = false; listeners.get('visibilitychange')(); nextFrame(9);
    assert.equal(actions.at(-1), 'home');
    blocked = true; nextFrame(10);
    assert.deepEqual(connections.at(-1), []);
    dispose(); dispose = null;
    assert.equal(listeners.size, 0);
    assert.equal(nextFrame, null);
  } finally {
    dispose?.();
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

function withBrowserInput(options, callback) {
  const originals = Object.fromEntries(['window', 'document', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const listeners = new Map();
  let nextFrame;
  let gamepads = [];
  const window = {
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: type => listeners.delete(type),
    requestAnimationFrame: listener => { nextFrame = listener; return 1; },
    cancelAnimationFrame: () => { nextFrame = null; },
  };
  const document = { hidden: false, hasFocus: () => true,
    addEventListener: window.addEventListener, removeEventListener: window.removeEventListener };
  const navigator = { getGamepads: () => gamepads };
  for (const [name, value] of Object.entries({ window, document, navigator })) {
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }
  const dispose = createInput(options);
  try {
    callback({
      tick(time, pads) { if (pads) gamepads = pads; nextFrame(time); },
      key(type, key, options = {}) {
        let prevented = false;
        listeners.get(type)({ key, preventDefault() { prevented = true; }, ...options });
        return prevented;
      },
    });
  } finally {
    dispose();
    for (const [name, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

test('disabled input reports connections but never emits or consumes keyboard/gamepad actions', () => {
  let enabled = false;
  const actions = [], modes = [], connections = [];
  withBrowserInput({ isEnabled: () => enabled, onAction: action => actions.push(action),
    onMode: mode => modes.push(mode), onConnection: pads => connections.push(pads) }, ({ tick, key }) => {
    tick(0, []);
    tick(1, [pad()]);
    tick(2, [pad({ held: [0, 16], axes: [1, 0] })]);
    assert.equal(key('keydown', 'Enter'), false);
    assert.equal(key('keydown', 'Escape', { shiftKey: true }), false);
    assert.equal(key('keydown', 'ArrowRight'), false);
    assert.deepEqual(actions, []);
    assert.deepEqual(modes, []);
    assert.deepEqual(connections.map(pads => pads.length), [0, 1]);
    enabled = true;
    tick(3); // All inputs are still held when control returns to the homepage.
    tick(4000);
    assert.deepEqual(actions, []);
    tick(4001, [pad({ held: [0], axes: [1, 0] })]);
    assert.deepEqual(actions, []); // Releasing only Home must not leak A/stick.
    tick(4002, [pad()]);
    tick(4003, [pad({ held: [0], axes: [1, 0] })]);
    assert.deepEqual(actions, ['confirm', 'right']);
    enabled = false;
    tick(4004, []);
    assert.deepEqual(connections.at(-1), []);
  });
});

test('launch handoff stops the current action batch and suppresses holds after an immediate return', () => {
  let enabled = true;
  const actions = [];
  withBrowserInput({ isEnabled: () => enabled, onAction(action) {
    actions.push(action);
    if (action === 'confirm') enabled = false;
  } }, ({ tick }) => {
    tick(0, [pad(), pad({ index: 1 })]);
    tick(1, [pad({ held: [0, 5], axes: [1, 0] }), pad({ index: 1, held: [0] })]);
    assert.deepEqual(actions, ['confirm']); // Neither shoulder, stick, nor P2 leaks.
    // The game exits before even one disabled animation frame has run.
    enabled = true;
    tick(2);
    tick(2000);
    assert.deepEqual(actions, ['confirm']);
    tick(2001, [pad(), pad({ index: 1 })]);
    tick(2002, [pad({ held: [5], axes: [1, 0] }), pad({ index: 1 })]);
    assert.deepEqual(actions, ['confirm', 'nextTab', 'right']);
  });
});

test('keyboard handoff discards held repeats and resumes only with a new press', () => {
  let enabled = true;
  const actions = [];
  withBrowserInput({ isEnabled: () => enabled, onAction(action) {
    actions.push(action);
    if (action === 'confirm') enabled = false;
  } }, ({ key }) => {
    key('keydown', 'ArrowRight');
    key('keydown', 'ArrowRight', { repeat: true });
    assert.deepEqual(actions, ['right', 'right']);
    key('keydown', 'Enter'); // Launch disables input synchronously.
    assert.equal(key('keydown', 'ArrowRight', { repeat: true }), false);
    enabled = true; // No gamepad polling is needed to notice the handoff.
    key('keydown', 'ArrowRight', { repeat: true });
    key('keydown', 'Enter', { repeat: true });
    key('keydown', 'Escape', { shiftKey: true, repeat: true });
    assert.deepEqual(actions, ['right', 'right', 'confirm']);
    key('keyup', 'ArrowRight');
    key('keydown', 'ArrowRight');
    key('keydown', 'ArrowRight', { repeat: true });
    assert.deepEqual(actions, ['right', 'right', 'confirm', 'right', 'right']);
  });
});
