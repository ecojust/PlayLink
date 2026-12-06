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

function autosaveGame(storage, document) {
  const data = new Map(), timers = new Map(), statuses = [];
  let now = 0, nextTimer = 0;
  const window = new EventTarget();
  window.localStorage = storage || {
    getItem:key => data.get(key) ?? null,
    setItem:(key, value) => data.set(key, value),
  };
  class SaveEvent extends Event {
    constructor(type, {detail, cancelable}) { super(type, {cancelable}); this.detail = detail; }
  }
  window.addEventListener('playlink:save-status', event => statuses.push(event.detail));
  vm.runInNewContext(code, {window, document, CustomEvent:SaveEvent,
    setTimeout:(callback, delay) => { const id = ++nextTimer; timers.set(id, {callback, due:now + delay}); return id; },
    clearTimeout:id => timers.delete(id),
  });
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  return {api:window.PlayLinkGamepad, window, data, timers, statuses, settle,
    async advance(ms) {
      const target = now + ms;
      for (;;) {
        const next = [...timers].filter(([, timer]) => timer.due <= target).sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        const [id, timer] = next;
        now = timer.due;
        timers.delete(id);
        timer.callback();
        await settle();
      }
      now = target;
      await settle();
    }
  };
}

test('autosave waits 30 seconds, reports real persistence and restores after reopening independently of input', async () => {
  const game = autosaveGame(), calls = [], callbackStates = [];
  const save = game.api.createAutosave({gameId:'campaign', capture:() => {
    calls.push('capture');
    assert.equal(game.statuses.at(-1).status, 'saving');
    return {level:4, inventory:['key'], paused:true};
  }, onStatus:status => callbackStates.push(status)});
  await game.advance(29999);
  assert.equal(game.data.size, 0);
  await game.advance(1);
  assert.deepEqual(calls, ['capture']);
  assert.deepEqual(game.statuses.map(s => s.status), ['saving', 'saved']);
  assert.equal(game.statuses[0].operationId, game.statuses[1].operationId);
  assert.equal(game.statuses[0].reason, 'timer');
  assert.equal(callbackStates[1].status, 'saved');
  assert.equal(game.api.readSave('campaign', 'auto').level, 4);
  save.stop();
  const reopened = autosaveGame(game.window.localStorage);
  let restored;
  const load = reopened.api.createAutosave({gameId:'campaign', capture:() => null, restore:value => { restored = value; }});
  assert.equal(await load.load(), true);
  assert.equal(restored.inventory[0], 'key');
  assert.equal(restored.paused, true);
  assert.deepEqual(reopened.statuses.map(s => s.status), ['loading', 'loaded']);
  load.stop();
});

test('unready and empty snapshots never replace valid saves or report success', async () => {
  const game = autosaveGame();
  game.api.writeSave('campaign', 'auto', {level:9});
  let ready = false, snapshot = null, captured = 0;
  const save = game.api.createAutosave({gameId:'campaign', ready:() => ready, capture:() => { captured++; return snapshot; }});
  await game.advance(30000);
  assert.equal(captured, 0);
  assert.deepEqual(game.statuses, []);
  ready = true;
  assert.equal(await save.saveNow(), null);
  assert.deepEqual(game.statuses.map(s => s.status), ['saving', 'skipped']);
  assert.equal(game.api.readSave('campaign', 'auto').level, 9);
  snapshot = NaN;
  assert.equal(await save.saveNow(), false);
  assert.equal(game.statuses.at(-1).status, 'error');
  assert.equal(game.api.readSave('campaign', 'auto').level, 9);
  save.stop();
});

test('overlapping autosaves share one capture and commit; custom persistence preserves structured data', async () => {
  const game = autosaveGame();
  let resolveCapture, resolveCommit, captures = 0, writes = 0;
  const snapshot = {inventory:new Map([['key', 2]]), bytes:new Uint8Array([1, 2])};
  snapshot.self = snapshot;
  const save = game.api.createAutosave({gameId:'structured', capture:() => {
    captures++;
    return new Promise(resolve => { resolveCapture = resolve; });
  }, persist:value => {
    assert.equal(value, snapshot);
    writes++;
    return new Promise(resolve => { resolveCommit = resolve; });
  }});
  const first = save.saveNow(), second = save.saveNow();
  assert.equal(first, second);
  await game.settle();
  await game.advance(60000);
  assert.equal(captures, 1);
  assert.equal(writes, 0);
  assert.equal(await save.load(), null);
  resolveCapture(snapshot); await game.settle();
  assert.equal(writes, 1);
  assert.deepEqual(game.statuses.map(s => s.status), ['saving']);
  resolveCommit(true);
  assert.equal(await first, true);
  assert.deepEqual(game.statuses.map(s => s.status), ['saving', 'saved']);
  assert.equal(game.data.size, 0);
  save.stop();
});

test('quota, serialization, capture and failed custom commits report errors and preserve previous data', async () => {
  let stored = '{"level":7}';
  const game = autosaveGame({getItem:() => stored, setItem:() => { throw new Error('Quota exceeded'); }});
  const save = game.api.createAutosave({gameId:'campaign', capture:() => ({level:8})});
  assert.equal(await save.saveNow(), false);
  assert.equal(game.statuses.at(-1).status, 'error');
  assert.equal(game.api.readSave('campaign', 'auto').level, 7);
  save.stop();
  const circular = {}; circular.self = circular;
  for (const options of [
    {capture:() => circular},
    {capture:() => { throw new Error('Not initialized'); }},
    {capture:() => ({level:8}), persist:async () => false},
    {capture:() => ({level:8}), persist:async () => undefined},
    {capture:() => ({level:8}), persist:async () => { throw new Error('Transaction aborted'); }},
  ]) {
    const failed = game.api.createAutosave({gameId:'campaign', ...options});
    assert.equal(await failed.saveNow(), false);
    assert.equal(game.statuses.at(-1).status, 'error');
    failed.stop();
  }
  const load = game.api.createAutosave({gameId:'campaign', capture:() => null, restore:() => false});
  assert.equal(await load.load(), false);
  stored = '{broken';
  assert.equal(await load.load(), false);
  assert.equal(game.statuses.at(-1).status, 'error');
  load.stop();
});

test('pause and page lifecycle suspend timers, resume after a full interval, and stop removes all future work', async () => {
  const game = autosaveGame();
  let captures = 0;
  const save = game.api.createAutosave({gameId:'campaign', capture:() => ({level:++captures})});
  save.pause();
  await game.advance(90000);
  assert.equal(captures, 0);
  assert.equal(await save.saveNow(), true); // Explicit pause stops periodic work, not a manual save.
  game.window.dispatchEvent(new Event('pagehide'));
  game.window.dispatchEvent(new Event('pageshow'));
  await game.advance(60000);
  assert.equal(captures, 1);
  save.resume();
  await game.advance(29999); assert.equal(captures, 1);
  await game.advance(1); assert.equal(captures, 2);
  game.window.dispatchEvent(new Event('pagehide'));
  await game.advance(60000); assert.equal(captures, 2);
  game.window.dispatchEvent(new Event('pageshow'));
  await game.advance(29999); assert.equal(captures, 2);
  await game.advance(1); assert.equal(captures, 3);
  save.stop(); save.resume();
  game.window.dispatchEvent(new Event('pageshow'));
  await game.advance(90000);
  assert.equal(captures, 3);
  assert.equal(game.timers.size, 0);
  assert.equal(await save.saveNow(), null);
});

test('stopping or leaving during capture prevents late writes and cancels only its own status operation', async () => {
  const game = autosaveGame();
  let resolveCapture;
  const save = game.api.createAutosave({gameId:'campaign', capture:() => new Promise(resolve => { resolveCapture = resolve; })});
  const pending = save.saveNow(); await game.settle();
  save.stop();
  resolveCapture({level:8});
  assert.equal(await pending, null);
  assert.equal(game.data.size, 0);
  assert.deepEqual(game.statuses.map(s => s.status), ['saving', 'cancelled']);
  assert.equal(game.statuses[0].operationId, game.statuses[1].operationId);

  let resolveRead, restored = false;
  const load = game.api.createAutosave({gameId:'campaign', capture:() => null,
    read:() => new Promise(resolve => { resolveRead = resolve; }), restore:() => { restored = true; }});
  const reading = load.load(); await game.settle();
  game.window.dispatchEvent(new Event('pagehide'));
  resolveRead({level:9});
  assert.equal(await reading, null);
  assert.equal(restored, false);
  assert.equal(game.statuses.at(-1).status, 'cancelled');
  assert.notEqual(game.statuses[0].operationId, game.statuses.at(-1).operationId);
  load.stop();
});

test('autosave observers cannot corrupt persistence and malformed options fail before creating a timer', async () => {
  const game = autosaveGame();
  for (const options of [{}, {gameId:'g'}, {gameId:'g', capture:() => 1, intervalMs:NaN},
    {gameId:'g', capture:() => 1, persist:true}]) {
    assert.throws(() => game.api.createAutosave(options));
  }
  assert.equal(game.timers.size, 0);
  const save = game.api.createAutosave({gameId:'g', capture:() => 0, onStatus:() => { throw new Error('UI failed'); }});
  assert.equal(await save.saveNow(), true);
  assert.equal(game.api.readSave('g', 'auto'), 0);
  assert.equal(game.statuses.at(-1).status, 'saved');
  save.stop();
  const missing = game.api.createAutosave({gameId:'missing', capture:() => null, restore:() => { throw new Error('Must not restore empty'); }});
  assert.equal(await missing.load(), null);
  assert.equal(game.statuses.at(-1).status, 'empty');
  missing.stop();
});

test('a status callback can stop capture without a late busy event or erase a completed save', async () => {
  const game = autosaveGame();
  let captured = false, save;
  save = game.api.createAutosave({gameId:'g', capture:() => { captured = true; return 1; },
    onStatus:status => { if (status.status === 'saving') save.stop(); }});
  assert.equal(await save.saveNow(), null);
  assert.equal(captured, false);
  assert.deepEqual(game.statuses.map(s => s.status), ['cancelled']);
  let completed;
  completed = game.api.createAutosave({gameId:'g', capture:() => 1,
    onStatus:status => { if (status.status === 'saved') completed.stop(); }});
  assert.equal(await completed.saveNow(), true);
  assert.equal(game.statuses.at(-1).status, 'saved');
  assert.equal(game.api.readSave('g', 'auto'), 1);
});

function saveDocument() {
  class Element {
    constructor(tag) { this.tagName = tag; this.attributes = {}; this.style = {}; this.children = []; this.hidden = false; }
    setAttribute(key, value) { this.attributes[key] = value; }
    getAttribute(key) { return this.attributes[key]; }
    append(...children) { this.children.push(...children); }
  }
  const document = Object.assign(new EventTarget(), {body:new Element('body'), documentElement:{lang:'zh-CN'},
    createElement:tag => new Element(tag)});
  function find(attribute, root = document.body) {
    if (Object.hasOwn(root.attributes, attribute)) return root;
    for (const child of root.children) { const found = find(attribute, child); if (found) return found; }
  }
  return {document, find};
}

test('standalone SDK shows accessible top persistence status and a shell can claim rendering without duplicates', async () => {
  const dom = saveDocument(), game = autosaveGame(undefined, dom.document);
  let finish;
  const save = game.api.createAutosave({gameId:'standalone', capture:() => ({level:1}),
    persist:() => new Promise(resolve => { finish = resolve; })});
  const saving = save.saveNow(); await game.settle();
  const indicator = dom.find('data-playlink-save-status');
  assert.equal(indicator.getAttribute('role'), 'status');
  assert.equal(indicator.getAttribute('aria-live'), 'polite');
  assert.equal(indicator.getAttribute('aria-busy'), 'true');
  assert.match(indicator.style.cssText, /position:fixed;top:/);
  assert.equal(dom.find('data-playlink-save-label').textContent, '正在保存…');
  finish(true); assert.equal(await saving, true);
  assert.equal(dom.find('data-playlink-save-spinner').hidden, true);
  assert.equal(dom.find('data-playlink-save-label').textContent, '已保存');
  await game.advance(1500);
  assert.equal(indicator.hidden, true);
  game.window.addEventListener('playlink:save-status', event => event.preventDefault());
  const claimed = save.saveNow(); await game.settle();
  assert.equal(indicator.hidden, true);
  finish(true); await claimed;
  assert.equal(indicator.hidden, true);
  save.stop();
});

test('fallback terminal events release only their operation and cannot hide another active save', async () => {
  const dom = saveDocument(), game = autosaveGame(undefined, dom.document);
  let firstCapture, secondCommit;
  const first = game.api.createAutosave({gameId:'g', slot:'one', capture:() => new Promise(resolve => { firstCapture = resolve; })});
  const second = game.api.createAutosave({gameId:'g', slot:'two', capture:() => 2,
    persist:() => new Promise(resolve => { secondCommit = resolve; })});
  const a = first.saveNow(); await game.settle();
  const b = second.saveNow(); await game.settle();
  first.stop();
  assert.equal(dom.find('data-playlink-save-status').hidden, false);
  assert.equal(dom.find('data-playlink-save-label').textContent, '正在保存…');
  firstCapture(1); await a;
  secondCommit(false);
  assert.equal(await b, false);
  assert.equal(dom.find('data-playlink-save-label').textContent, '保存失败');
  assert.equal(dom.find('data-playlink-save-status').getAttribute('aria-busy'), 'false');
  second.stop();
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
