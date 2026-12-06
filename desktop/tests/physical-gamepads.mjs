import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAMEPAD_KEYS, captureGamepad, isGamepadNeutral, detectGamepadBinding, makeGamepadProfile,
  loadGamepadProfile, saveGamepadProfile, deleteGamepadProfile, normalizeGamepad, createPhysicalGamepadReader
} from '../src/physical-gamepads.ts';

function pad({id = 'USB controller', index = 0, mapping = 'standard', axes = [0, 0, 0, 0], buttons = []} = {}) {
  return {id, index, mapping, connected:true, axes,
    buttons:Array.from({length:17}, (_, i) => ({value:buttons[i] ?? 0, pressed:(buttons[i] ?? 0) >= .5, touched:false}))};
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const bindingMap = () => Object.fromEntries(GAMEPAD_KEYS.map((key, index) => [key, {kind:'button', index}]));
function storage() {
  const values = new Map();
  return {values, getItem:key => values.get(key), setItem:(key, value) => values.set(key, value), removeItem:key => values.delete(key)};
}

test('standard input retains analog controls and device index; unknown hardware is never guessed', () => {
  const raw = pad({index:3, buttons:[0, .4, .75], axes:[.3, -2, NaN, Infinity]});
  const normalized = normalizeGamepad(raw);
  assert.equal(normalized.index, 3);
  assert.deepEqual(normalized.buttons.slice(0, 2), [0, .4]);
  assert.equal(raw.buttons[2].pressed, true);
  assert.equal(normalized.buttons[2], .75);
  assert.deepEqual(normalized.axes, [.3, -1, 0, 0]);
  assert.equal(normalizeGamepad(pad({id:'Hello Kitty Switch', mapping:''})), null);
  assert.equal(normalizeGamepad({...raw, connected:false}), null);
});

test('calibration detects button, opposite stick directions and hats from a copied neutral baseline', () => {
  const raw = pad({mapping:''});
  const baseline = captureGamepad(raw);
  raw.buttons[2].pressed = true;
  raw.buttons[2].value = 1;
  assert.deepEqual(detectGamepadBinding(baseline, raw), {kind:'button', index:2});
  assert.equal(baseline.buttons[2].pressed, false);
  assert.equal(isGamepadNeutral(raw, baseline), false);
  raw.buttons[2].pressed = false;
  raw.buttons[2].value = 0;
  raw.axes[0] = -.8;
  assert.deepEqual(detectGamepadBinding(baseline, raw), {kind:'axis', index:0, neutral:0, target:-.8});
  raw.axes[0] = .08;
  assert.equal(detectGamepadBinding(baseline, raw), null);
  assert.equal(isGamepadNeutral(raw, baseline), true);
  const hat = pad({mapping:'', axes:[0, 0, 3.2857]});
  assert.deepEqual(detectGamepadBinding(hat, {...hat, axes:[0, 0, -1]}), {kind:'hat', index:2, neutral:3.2857, target:-1});
  assert.equal(detectGamepadBinding(baseline, {...raw, index:1}), null);
});

test('calibrated nonstandard devices use canonical nine keys and learned stick analog travel', () => {
  const raw = pad({mapping:''});
  const bindings = bindingMap();
  bindings.LEFT = {kind:'axis', index:0, neutral:0, target:-1};
  bindings.RIGHT = {kind:'axis', index:0, neutral:0, target:1};
  bindings.UP = {kind:'axis', index:1, neutral:0, target:-1};
  bindings.DOWN = {kind:'axis', index:1, neutral:0, target:1};
  const profile = makeGamepadProfile(raw, bindings);
  const normalized = normalizeGamepad(pad({mapping:'', buttons:[0, 0, 0, 0, 1, 1], axes:[.65, -.8, 0, 0]}), profile);
  assert.equal(normalized.buttons[0], 1); // Learned A is raw button 5, not raw button 0.
  assert.equal(normalized.buttons[9], 1);
  assert.equal(normalized.buttons[12], .8);
  assert.equal(normalized.buttons[15], .65);
  assert.deepEqual(normalized.axes, [.65, -.8, 0, 0]);
  assert.equal(makeGamepadProfile(raw, {A:{kind:'button', index:0}}), null);
  assert.equal(makeGamepadProfile(raw, {...bindings, A:{kind:'button', index:999}}), null);
  assert.equal(makeGamepadProfile(raw, {...bindings, B:bindings.A}), null);
  assert.equal(makeGamepadProfile(raw, {...bindings, DOWN:{kind:'axis', index:0, neutral:0, target:.9}}), null);
});

test('8-way HID hat neutral and diagonals map without stuck directions', () => {
  const raw = pad({mapping:'', axes:[3.2857]});
  const bindings = bindingMap();
  for (const [key, target] of [['UP', -1], ['RIGHT', -3 / 7], ['DOWN', 1 / 7], ['LEFT', 5 / 7]]) {
    bindings[key] = {kind:'hat', index:0, neutral:3.2857, target};
  }
  const profile = makeGamepadProfile(raw, bindings);
  assert.deepEqual(normalizeGamepad(raw, profile).buttons.slice(12, 16), [0, 0, 0, 0]);
  const diagonal = normalizeGamepad({...raw, axes:[-5 / 7]}, profile);
  assert.deepEqual(diagonal.buttons.slice(12, 16), [1, 0, 0, 1]);
});

test('saved profiles match identity and shape, tolerate malformed storage, and can be cleared', () => {
  const raw = pad({mapping:''}), store = storage(), profile = makeGamepadProfile(raw, bindingMap());
  assert.equal(saveGamepadProfile(raw, profile, store), true);
  assert.deepEqual(loadGamepadProfile(raw, store), profile);
  assert.equal(loadGamepadProfile({...raw, id:'Other'}, store), null);
  assert.equal(loadGamepadProfile({...raw, axes:[0, 0]}, store), null);
  const key = [...store.values.keys()][0];
  store.values.set(key, '{oops');
  assert.equal(loadGamepadProfile(raw, store), null);
  store.values.set(key, JSON.stringify({...profile, bindings:{A:{kind:'button', index:0}}}));
  assert.equal(loadGamepadProfile(raw, store), null);
  assert.equal(saveGamepadProfile(raw, profile, {setItem() { throw new Error('quota'); }}), false);
  assert.equal(deleteGamepadProfile(raw, store), true);
  assert.equal(loadGamepadProfile(raw, store), null);
});

test('reader serializes writes, preserves rapid press-release transitions and coalesces analog-only changes', async () => {
  const sent = [], releases = [];
  const reader = createPhysicalGamepadReader({getProfile:() => null,
    send:pads => { sent.push(structuredClone(pads)); return new Promise(resolve => releases.push(resolve)); }});
  reader.sample([pad()]);
  reader.sample([pad({buttons:[1]})]);
  reader.sample([pad({buttons:[1], axes:[.2, 0, 0, 0]})]);
  reader.sample([pad({buttons:[1], axes:[.3, 0, 0, 0]})]);
  reader.sample([pad()]);
  assert.equal(sent.length, 1);
  releases.shift()(); await tick();
  assert.equal(sent[1][0].buttons[0], 1);
  assert.equal(sent[1][0].axes[0], .3);
  releases.shift()(); await tick();
  assert.equal(sent[2][0].buttons[0], 0);
  releases.shift()(); await tick();
  const closed = reader.close();
  assert.deepEqual(sent.at(-1), []);
  releases.shift()(); await closed;
});

test('reader gates held controls on attach/resume, releases on suspend/unplug and sends stale-input heartbeats', async () => {
  let time = 0;
  const sent = [];
  const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time,
    send:async pads => { sent.push(structuredClone(pads)); }});
  reader.sample([pad({buttons:[1], axes:[1, 0, 0, 0]})]); await tick();
  assert.equal(sent[0][0].buttons[0], 0);
  assert.equal(sent[0][0].axes[0], 0);
  reader.sample([pad()]); await tick();
  reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 1);
  const count = sent.length;
  time = 499; reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(sent.length, count);
  time = 500; reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(sent.length, count + 1);
  reader.suspend(); await tick();
  assert.deepEqual(sent.at(-1), []);
  reader.resume(); reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 0);
  reader.sample([]); await tick();
  assert.deepEqual(sent.at(-1), []);
  await reader.close();
});

test('reader releases a rejected host write and retries with neutral gating after a cooldown', async () => {
  const sent = [], errors = [];
  let reject = false, time = 0;
  const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time, onError:error => errors.push(error),
    send:async pads => { sent.push(pads); if (reject) { reject = false; throw new Error('session closed'); } }});
  reader.sample([pad()]); await tick();
  reject = true;
  reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(errors.length, 1);
  assert.deepEqual(sent.at(-1), []);
  const count = sent.length;
  time = 499;
  reader.sample([pad({buttons:[1]})]); await tick();
  assert.equal(sent.length, count);
  time = 500;
  reader.sample([pad({buttons:[1], axes:[1, 0, 0, 0]})]); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 0, 'Recovery must not replay a held action');
  assert.equal(sent.at(-1)[0].axes[0], 0);
  reader.sample([pad()]); await tick();
  reader.sample([pad({buttons:[1], axes:[.75, 0, 0, 0]})]); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 1);
  assert.equal(sent.at(-1)[0].axes[0], .75);
  await reader.close();
});

test('a temporary Gamepad API failure recovers after reconnect without a window focus change', async () => {
  const sent = [], errors = [];
  let time = 0, unavailable = false, devices = [pad()];
  const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time,
    getGamepads:() => { if (unavailable) throw new Error('temporary read failure'); return devices; },
    onError:error => errors.push(error), send:async pads => { sent.push(structuredClone(pads)); }});
  reader.sample(); await tick();
  devices = [pad({buttons:[1]})];
  reader.sample(); await tick();
  unavailable = true;
  reader.sample(); await tick();
  assert.equal(errors.length, 1);
  assert.deepEqual(sent.at(-1), []);
  time = 500;
  unavailable = false;
  devices = [];
  reader.sample(); await tick();
  devices = [pad({index:2, buttons:[1]})];
  reader.sample(); await tick();
  assert.equal(sent.at(-1)[0].index, 2);
  assert.equal(sent.at(-1)[0].buttons[0], 0);
  devices = [pad({index:2})];
  reader.sample(); await tick();
  devices = [pad({index:2, buttons:[1]})];
  reader.sample(); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 1);
  await reader.close();
});

test('fault retries remain bounded and cannot resume an explicitly suspended or closed reader', async () => {
  const sent = [], errors = [];
  let time = 0, reads = 0, unavailable = true;
  const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time,
    getGamepads:() => { reads++; if (unavailable) throw new Error('unavailable'); return [pad()]; },
    onError:error => errors.push(error), send:async pads => { sent.push(structuredClone(pads)); }});
  reader.sample(); await tick();
  for (time = 1; time < 500; time++) reader.sample();
  assert.equal(reads, 1);
  reader.sample(); await tick();
  assert.equal(reads, 2);
  assert.equal(errors.length, 2);
  reader.suspend(); await tick();
  unavailable = false;
  time = 1500;
  const count = sent.length;
  reader.sample(); await tick();
  assert.equal(sent.length, count);
  assert.equal(reads, 2);
  reader.resume(); reader.sample(); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 0);
  await reader.close();
  const closedCount = sent.length;
  time = 2000;
  reader.resume(); reader.sample(); await tick();
  assert.equal(sent.length, closedCount);
});

test('a late rejected write cannot undo a focus suspension or close', async () => {
  for (const action of ['suspend', 'close']) {
    const sent = [];
    let time = 0, rejectHeld;
    const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time,
      send:pads => {
        sent.push(structuredClone(pads));
        if (pads[0]?.buttons[0] === 1) return new Promise((_, reject) => { rejectHeld = reject; });
        return Promise.resolve();
      }});
    reader.sample([pad()]); await tick();
    reader.sample([pad({buttons:[1]})]);
    const stopped = reader[action]();
    rejectHeld(new Error('late host failure'));
    await stopped; await tick();
    assert.deepEqual(sent.at(-1), []);
    const count = sent.length;
    time = 1000;
    reader.sample([pad({buttons:[1]})]); await tick();
    assert.equal(sent.length, count, `${action} must remain effective after the retry deadline`);
    if (action === 'suspend') {
      reader.resume(); reader.sample([pad({buttons:[1]})]); await tick();
      assert.equal(sent.at(-1)[0].buttons[0], 0);
    }
    await reader.close();
  }
});

test('unplugging and replacing a device at the same index resets neutral gating and profile lookup', async () => {
  const sent = [], store = storage();
  const reader = createPhysicalGamepadReader({getProfile:pad => loadGamepadProfile(pad, store),
    send:async pads => { sent.push(structuredClone(pads)); }});
  reader.sample([pad()]); await tick();
  reader.sample([pad({buttons:[1]})]); await tick();
  reader.sample([]); await tick();
  reader.sample([pad({id:'Replacement', buttons:[1]})]); await tick();
  assert.equal(sent.at(-1)[0].id, 'Replacement');
  assert.equal(sent.at(-1)[0].buttons[0], 0);
  const unknown = pad({mapping:'', id:'Kitty'});
  reader.sample([unknown]); await tick();
  assert.deepEqual(sent.at(-1), []);
  saveGamepadProfile(unknown, makeGamepadProfile(unknown, bindingMap()), store);
  reader.sample([unknown]); await tick();
  assert.equal(sent.at(-1)[0].id, 'Kitty');
  unknown.buttons[5] = {pressed:true, value:1, touched:true};
  reader.sample([unknown]); await tick();
  assert.equal(sent.at(-1)[0].buttons[0], 1);
  deleteGamepadProfile(unknown, store);
  reader.sample([unknown]); await tick();
  assert.deepEqual(sent.at(-1), []);
  await reader.close();
});

test('a stalled host cannot build an unbounded queue or leave queued button presses after overflow', async () => {
  const sent = [], releases = [], errors = [];
  let time = 0;
  const reader = createPhysicalGamepadReader({getProfile:() => null, now:() => time, onError:error => errors.push(error),
    send:pads => { sent.push(pads); return new Promise(resolve => releases.push(resolve)); }});
  reader.sample([pad()]);
  for (let i = 0; i < 70; i++) reader.sample([pad({buttons:[i % 2 ? 0 : 1]})]);
  assert.equal(errors.length, 1);
  time = 500;
  for (let i = 0; i < 70; i++) reader.sample([pad({buttons:[i % 2 ? 0 : 1]})]);
  assert.equal(errors.length, 1, 'Do not queue retries behind a stalled write');
  releases.shift()(); await tick();
  assert.deepEqual(sent.at(-1), []);
  reader.sample([pad({buttons:[1]})]);
  assert.equal(sent.length, 2, 'Recovery must wait for the release write as well');
  releases.shift()(); await tick();
  assert.equal(sent.length, 2);
  reader.sample([pad({buttons:[1]})]);
  assert.equal(sent.at(-1)[0].buttons[0], 0);
  releases.shift()(); await tick();
  const closed = reader.close(); releases.shift()(); await closed;
});
