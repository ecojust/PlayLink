import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../frame-bridge.js', import.meta.url), 'utf8');
function fixture() {
  const sent = [], frames = new Map();
  let frameId = 0;
  const parent = { postMessage(message, origin) { sent.push({ message, origin }); } };
  const window = new EventTarget();
  window.parent = parent;
  window.requestAnimationFrame = callback => { frames.set(++frameId, callback); return frameId; };
  window.cancelAnimationFrame = id => frames.delete(id);
  const document = new EventTarget();
  document.currentScript = { dataset: { session: 'launch-123', parentOrigin: 'https://example.test' } };
  document.hidden = false;
  document.hasFocus = () => document.focused;
  document.focused = true;
  parent.document = { hasFocus: () => parent.focused ?? document.focused };
  let pads = [];
  const navigator = { getGamepads: () => pads };
  vm.runInNewContext(source, { window, document, navigator, location: { origin: 'https://example.test' }, URL });
  const event = (type, properties = {}) => Object.assign(new Event(type, { cancelable: true }), properties);
  const message = (data, extra = {}) => window.dispatchEvent(event('message', {
    data: { session: 'launch-123', ...data }, origin: 'https://example.test', source: parent, ...extra,
  }));
  return {
    window, document, parent, sent, frames, event, message,
    init: () => message({ type: 'playlink:frame-init' }),
    step() { const pending = [...frames.values()]; frames.clear(); for (const callback of pending) callback(); },
    pads: value => { pads = value; },
    exits: () => sent.filter(item => item.message.type === 'puretv:game-exit'),
  };
}
function pad(held = [], options = {}) {
  return { index: 0, id: 'standard fixture', mapping: 'standard', connected: true,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: Number(held.includes(i)) })), ...options };
}

test('child advertises ready and requires the exact parent, origin and launch session', () => {
  const f = fixture();
  assert.equal(f.sent[0].message.type, 'playlink:frame-ready');
  assert.equal(f.sent[0].message.session, 'launch-123');
  assert.equal(f.sent[0].origin, 'https://example.test');
  f.message({ type: 'playlink:frame-init', session: 'stale' });
  f.message({ type: 'playlink:frame-init' }, { origin: 'https://other.test' });
  f.message({ type: 'playlink:frame-init' }, { source: {} });
  assert.equal(f.frames.size, 0);
  assert.equal(f.window.PlayLinkFrame.requestExit(), false);
  f.init();
  assert.equal(f.frames.size, 1);
});

test('Home waits for release after handoff, sends one exit and cleans up input', () => {
  const f = fixture(); f.pads([pad([16])]); f.init(); f.step(); f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad()]); f.step(); f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
  assert.equal(f.exits()[0].message.reason, 'home');
  assert.equal(f.exits()[0].message.session, 'launch-123');
  assert.equal(f.frames.size, 0);
  assert.equal(f.window.PlayLinkFrame, undefined);
  f.step(); assert.equal(f.exits().length, 1);
});

test('Select + Start is sampled within one standard controller', () => {
  const f = fixture(); f.pads([pad()]); f.init(); f.step();
  f.pads([pad([8]), pad([9], { index: 1 })]); f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad([8, 9])]); f.step();
  assert.equal(f.exits().length, 1);
});

test('reconnections and nonstandard layouts cannot activate held exit input', () => {
  const f = fixture(); f.pads([pad()]); f.init(); f.step();
  f.pads([]); f.step();
  f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad([16], { mapping: '' })]); f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad()]); f.step(); f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
});

test('visibility, focus and persisted pagehide require a fresh input edge', () => {
  const f = fixture(); f.pads([pad()]); f.init(); f.step();
  f.document.focused = false; f.pads([pad([16])]); f.step();
  f.document.focused = true; f.step();
  assert.equal(f.exits().length, 0);
  f.document.hidden = true; f.step(); f.document.hidden = false; f.step();
  assert.equal(f.exits().length, 0);
  f.window.dispatchEvent(f.event('pagehide', { persisted: true }));
  assert.equal(f.frames.size, 0);
  f.window.dispatchEvent(f.event('pageshow', { persisted: true })); f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad()]); f.step(); f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
});

test('ordinary game keys are untouched; Shift + Escape sends a child exit message', () => {
  const f = fixture(); f.init();
  for (const key of ['Escape', 'ArrowLeft', 'Enter']) {
    const event = f.event('keydown', { key, shiftKey: false });
    f.window.dispatchEvent(event); assert.equal(event.defaultPrevented, false);
  }
  assert.equal(f.exits().length, 0);
  const event = f.event('keydown', { key: 'Escape', shiftKey: true });
  f.window.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.exits()[0].message.reason, 'keyboard');
});

test('authenticated stop cancels sampling and removes the explicit game exit API', () => {
  const f = fixture(); f.init();
  f.message({ type: 'playlink:frame-stop', session: 'stale' });
  assert.equal(f.frames.size, 1);
  const api = f.window.PlayLinkFrame;
  f.message({ type: 'playlink:frame-stop' });
  assert.equal(f.frames.size, 0);
  assert.equal(api.requestExit('menu'), false);
  assert.equal(f.exits().length, 0);
});

test('games can explicitly request a return through the message-only API', () => {
  const f = fixture(); f.init();
  assert.equal(f.window.PlayLinkFrame.requestExit('game-menu'), true);
  assert.equal(f.exits()[0].message.reason, 'game-menu');
});


for (const held of [[16], [8, 9]]) {
  test(`child exit remains active while a parent control is focused (${held.join('+')})`, () => {
    const f = fixture(); f.pads([pad()]); f.init(); f.step();
    f.document.focused = false;
    f.parent.focused = true;
    f.window.dispatchEvent(f.event('blur'));
    f.step();
    f.pads([pad(held)]); f.step();
    assert.equal(f.exits().length, 1);
    assert.equal(f.exits()[0].message.reason, 'home');
  });
}

test('losing application focus blocks exit until a fresh press after focus returns', () => {
  const f = fixture(); f.pads([pad()]); f.init(); f.step();
  f.document.focused = false;
  f.parent.focused = false;
  f.window.dispatchEvent(f.event('blur'));
  f.pads([pad([16])]); f.step(); f.step();
  assert.equal(f.exits().length, 0);
  f.parent.focused = true; f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad()]); f.step();
  f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
});

test('inaccessible parent focus falls back to the game document', () => {
  const f = fixture();
  Object.defineProperty(f.parent, 'document', { get() { throw new Error('Access denied'); } });
  f.pads([pad()]); f.init(); f.step();
  f.document.focused = false; f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 0);
  f.document.focused = true; f.step();
  assert.equal(f.exits().length, 0);
  f.pads([pad()]); f.step(); f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
});


test('moving focus to a parent control preserves an immediate Home edge', () => {
  const f = fixture(); f.pads([pad()]); f.init(); f.step();
  f.document.focused = false;
  f.parent.focused = true;
  f.window.dispatchEvent(f.event('blur'));
  f.pads([pad([16])]); f.step();
  assert.equal(f.exits().length, 1);
});
