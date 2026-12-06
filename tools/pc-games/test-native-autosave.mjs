// Native save formats must survive the shared 30-second lifecycle, including blocked storage.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sdk = fs.readFileSync(path.join(root, 'playlink-joystick/playlink-gamepad.js'), 'utf8');
const ids = ['alchemists-lattice', 'solder-and-rain', 'oathstones', 'neon-arcana', 'atlas-of-ink', 'starbase-spooky', 'sugarplum-drop', 'starsling'];
function environment() {
  const values = new Map(), timers = new Map(), statuses = [];
  let blocked = false, blockedKey = null, serial = 0;
  const storage = { getItem: key => values.get(key) ?? null, setItem(key, value) { if (blocked && (!blockedKey || blockedKey === key)) throw new Error('quota exceeded'); values.set(key, String(value)); }, removeItem: key => values.delete(key) };
  const document = Object.assign(new EventTarget(), { hidden: false });
  const window = Object.assign(new EventTarget(), { localStorage: storage });
  class CustomEvent extends Event { constructor(type, options) { super(type, options); this.detail = options.detail; } }
  window.addEventListener('playlink:save-status', event => statuses.push(event.detail));
  const context = vm.createContext({ window, document, localStorage: storage, CustomEvent, navigator: {}, location: { search: '' }, URL, URLSearchParams, setTimeout(fn, ms) { const id = ++serial; timers.set(id, { fn, ms }); return id; }, clearTimeout(id) { timers.delete(id); } });
  vm.runInContext(sdk, context);
  globalThis.localStorage = storage;
  return { context, values, statuses, block(key = null) { blocked = true; blockedKey = key; }, unblock() { blocked = false; }, async tick() { const [id, timer] = [...timers][0]; assert.equal(timer.ms, 30000); timers.delete(id); timer.fn(); await new Promise(setImmediate); await new Promise(setImmediate); } };
}
for (const id of ids) test(`${id}: native payload survives a 30s save and Continue; title and quota failure are safe`, async () => {
  const base = path.join(root, 'reference/joystick-games', id, 'src/js');
  const model = await import(pathToFileURL(path.join(base, 'sim/game.js')));
  const save = await import(pathToFileURL(path.join(base, 'save.js')));
  const state = model.newGame(731);
  if (id === 'solder-and-rain') model.act(state, { t: 'campaign', seed: 731 });
  const env = environment();
  Object.assign(env.context, { G: state, mode: id === 'oathstones' ? 'camp' : 'play', captureSave: save.captureSave, persistSave: save.persistSave });
  const source = fs.readFileSync(path.join(base, 'main.js'), 'utf8');
  const start = source.lastIndexOf('window.PlayLinkGamepad?.createAutosave({');
  assert.ok(start >= 0, `${id} must register the lifecycle`);
  vm.runInContext(source.slice(start), env.context);
  await env.tick();
  assert.deepEqual(env.statuses.map(s => s.status), ['saving', 'saved']);
  const restored = save.loadGame();
  assert.ok(restored, 'existing Continue loader must accept the autosave');
  assert.deepEqual(save.captureSave(restored), save.captureSave(state));
  const before = new Map(env.values);
  env.block();
  await env.tick();
  assert.deepEqual(env.statuses.slice(-2).map(s => s.status), ['saving', 'error']);
  assert.deepEqual(env.values, before, 'failed storage must preserve the previous save');
  env.unblock();
  if (id === 'solder-and-rain') state.phase = 'title'; else env.context.mode = 'title';
  const count = env.statuses.length;
  await env.tick();
  assert.equal(env.statuses.length, count, 'title/attract mode must not write or claim a save');
  for (const entry of ['tv.html', 'android-entry.html']) {
    const shipped = fs.readFileSync(path.join(root, 'game-library/web', id, entry), 'utf8');
    assert.equal((shipped.match(/PlayLink autosave: native save format/g) || []).length, 1);
    assert.ok(shipped.includes(`gameId: "${id}"`));
  }
});

test('story-thief: automatic slot restores inventory and position; busy scenes and finale skip', async () => {
  const base = path.join(root, 'reference/joystick-games/story-thief/src/js');
  const { state, persistAutosave, latestSave } = await import(pathToFileURL(path.join(base, 'state.js')));
  state.reset(); state.give('rope'); state.award('rope');
  const env = environment();
  Object.assign(env.context, { state, persistAutosave, E: { running: true, busy: false }, player: { x: 91, y: 146, dir: 'left' } });
  const source = fs.readFileSync(path.join(base, 'main.js'), 'utf8');
  vm.runInContext(source.slice(source.lastIndexOf('window.PlayLinkGamepad?.createAutosave({')), env.context);
  await env.tick();
  const saved = latestSave();
  assert.deepEqual(saved.inv, ['rope']); assert.deepEqual(saved.pos, [91, 146, 'left']);
  state.reset(); state.load(saved); assert.equal(state.has('rope'), true); assert.equal(state.score, saved.score);
  const count = env.statuses.length;
  env.context.E.busy = true; await env.tick(); assert.equal(env.statuses.length, count);
  env.context.E.busy = false; state.set('finale'); await env.tick(); assert.equal(env.statuses.length, count);
  state.set('finale', false); env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
});

test('emberbrood: automatic RPG slot retains native version and restores the warden', async () => {
  const base = path.join(root, 'reference/joystick-games/emberbrood/src/js');
  const model = await import(pathToFileURL(path.join(base, 'game/state.js')));
  const save = await import(pathToFileURL(path.join(base, 'game/save.js')));
  const { SAVE_KEY } = await import(pathToFileURL(path.join(base, 'data/constants.js')));
  const { bus } = await import(pathToFileURL(path.join(base, 'core/bus.js')));
  model.newGame('native-autosave', 'River');
  const env = environment();
  Object.assign(env.context, { Xn: true, ve: () => "place", Fr: model.serialize, qo: slot => `${SAVE_KEY}.${slot}`, v: bus });
  const source = fs.readFileSync(path.join(root, 'game-library/web/emberbrood/tv.html'), 'utf8');
  const start = source.lastIndexOf('window.PlayLinkGamepad?.createAutosave({');
  vm.runInContext(source.slice(start, source.indexOf('\n});', start) + 4), env.context);
  await env.tick();
  const saved = save.readSlot('auto');
  assert.equal(saved.wardenName, 'River'); assert.equal(saved.version, 4);
  model.newGame('other', 'Other'); assert.equal(save.loadFrom('auto'), true); assert.equal(model.state.wardenName, 'River');
  env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
  env.context.Xn = false; const count = env.statuses.length; await env.tick(); assert.equal(env.statuses.length, count);
});

test('lumenrift: complete session and checkpoints restore; index failure does not report success', async () => {
  const { buildSync } = await import(pathToFileURL(path.join(root, 'desktop/node_modules/esbuild/lib/main.js')));
  const base = path.join(root, 'reference/joystick-games/lumenrift/src');
  const load = async file => {
    const built = buildSync({ entryPoints: [path.join(base, file)], bundle: true, platform: 'node', format: 'esm', write: false });
    return import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
  };
  const { Game } = await load('game/game.ts');
  const session = await load('ui/sessions.ts');
  const game = new Game(731, 'normal', 'night');
  const env = environment(), app = { game, attract: null, sessionId: '0', sessionCreated: 100, checkpoints: [game.toSave()] };
  const source = fs.readFileSync(path.join(root, 'game-library/web/lumenrift/lumenrift.js'), 'utf8');
  const start = source.indexOf('window.PlayLinkGamepad?.createAutosave({gameId:"lumenrift"');
  const end = source.indexOf('}),requestAnimationFrame', start) + 2;
  assert.ok(start > 0 && end > start);
  Object.assign(env.context, { playLinkCaptureSession: session.captureSession, playLinkPersistSession: session.persistSession, app });
  vm.runInContext(`(function(){${source.slice(start, end)}}).call(app)`, env.context);
  await env.tick();
  const saved = session.loadSession('0');
  assert.equal(saved.v, 2); assert.equal(saved.checkpoints.length, 1);
  assert.deepEqual(Game.fromSave(saved.game).toSave(), game.toSave());
  assert.equal(session.listSessions()[0].id, '0');
  env.block('lumen.sessions'); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
  const count = env.statuses.length; app.attract = {}; await env.tick(); assert.equal(env.statuses.length, count);
});

function shippedRegistration(id, file) {
  const source = fs.readFileSync(path.join(root, 'game-library/web', id, file), 'utf8');
  const start = source.lastIndexOf('globalThis.PlayLinkGamepad?.createAutosave({');
  assert.ok(start >= 0, `${id} shipped hook`);
  const end = source.indexOf('});', start) + 3;
  return source.slice(start, end);
}
function globalSdk(env) { env.context.PlayLinkGamepad = env.context.window.PlayLinkGamepad; }

test('backroad-rally: live native career checkpoint restores unlocks and stage; blocked writes retain old checkpoint', async () => {
  const { transformSync } = await import(pathToFileURL(path.join(root, 'desktop/node_modules/esbuild/lib/main.js')));
  let source = fs.readFileSync(path.join(root, 'reference/joystick-games/backroad-rally/src/upstream/src/game/save.ts'), 'utf8');
  source = source.replace(/import .*?from '\.\.\/settings';/, '').replaceAll('export ', '');
  const env = environment(); globalSdk(env);
  Object.assign(env.context, { readSection: key => JSON.parse(env.context.localStorage.getItem('backroad-rally.' + key)), writeSection: (key, value) => env.context.localStorage.setItem('backroad-rally.' + key, JSON.stringify(value)) });
  vm.runInContext(transformSync(source, { loader: 'ts' }).code + ';globalThis.nativeSave={defaultSave,writeSave,loadSave};', env.context);
  const native = env.context.nativeSave, state = native.defaultSave();
  state.career = { active: true, season: 1, rally: 2, stage: 1, restartsLeft: 2 };
  native.writeSave(state);
  state.career.stage = 2; state.unlocks.cars.push('manta');
  await env.tick();
  assert.equal(env.statuses.at(-1).status, 'saved');
  assert.equal(native.loadSave().career.stage, 2); assert.ok(native.loadSave().unlocks.cars.includes('manta'));
  env.block(); state.career.stage = 3; await env.tick(); assert.equal(env.statuses.at(-1).status, 'error'); assert.equal(native.loadSave().career.stage, 2);
  const prod = fs.readFileSync(path.join(root, 'game-library/web/backroad-rally/assets/index-DnCJbUI6.js'), 'utf8');
  assert.ok(prod.includes('playLinkCareerCapture=()=>e'));
  assert.ok(prod.includes('playLinkCareerCapture=()=>({...this.save,career:this.career})'));
});

test('night-racer: native garage profile retries coins/upgrades without changing other profile fields', async () => {
  const base = path.join(root, 'reference/joystick-games/night-racer/src/src');
  const env = environment(); globalSdk(env);
  const { createStore } = await import(pathToFileURL(path.join(base, 'tv-storage.js')));
  const { createProfile } = await import(pathToFileURL(path.join(base, 'profile.js')));
  const store = createStore(env.context.localStorage); store.set('nr-lang', 'en');
  const profile = createProfile(store);
  env.block(); profile.earn(1000); assert.equal(profile.upgrade('engine'), true); env.unblock();
  Object.assign(env.context, { bi: profile, Jt: store });
  vm.runInContext(shippedRegistration('night-racer', 'tv.html'), env.context);
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'saved');
  const loaded = createProfile(createStore(env.context.localStorage));
  assert.deepEqual(loaded.data, profile.data); assert.equal(store.get('nr-lang'), 'en');
  env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
});

test('dolmus: 30s native completed-shift checkpoint restores campaign and skips capture modes', async () => {
  const env = environment(); globalSdk(env);
  const best = { total: 240, endless: 0, stars: [3, 2, 0, 0, 0, 0, 0, 0], fares: [100, 140, 0, 0, 0, 0, 0, 0] }, run = { level: 2, total: 240, stars: [3, 2] };
  Object.assign(env.context, { An: best, zn: run, Zg: 'arena.dolmus.save' });
  vm.runInContext(shippedRegistration('dolmus', 'game.js'), env.context);
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'saved');
  const source = fs.readFileSync(path.join(root, 'reference/joystick-games/dolmus/src/game.js'), 'utf8');
  const loader = source.slice(source.indexOf('const LEVEL_COUNT = 8;'), source.indexOf('const writeSave ='));
  const reload = vm.createContext({ KEY_SAVE: 'arena.dolmus.save', lsGet: key => JSON.parse(env.context.localStorage.getItem(key)) });
  vm.runInContext(loader + ';globalThis.restored={best,run:runSave};', reload);
  assert.deepEqual(JSON.parse(JSON.stringify(reload.restored)), { best, run });
  env.context.location.search = '?capture=1'; const count = env.statuses.length; await env.tick(); assert.equal(env.statuses.length, count);
  env.context.location.search = ''; env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
});

test('last-track: native career store survives periodic commit and respects memory-only sessions and quota errors', async () => {
  const base = path.join(root, 'game-library/web/last-track/src');
  const { createSaveStore, defaultSave } = await import(pathToFileURL(path.join(base, 'data/saveStore.js')));
  const { getDefaultStorage, createMemoryStorage } = await import(pathToFileURL(path.join(base, 'core/storage.js')));
  const env = environment(); globalSdk(env);
  const storage = getDefaultStorage(), store = createSaveStore(storage), saveData = defaultSave();
  saveData.cash = 9876; saveData.races = 4; saveData.wins = 2; saveData.upgrades.engine = 1;
  Object.assign(env.context, { storage, store, saveData, disposed: false, flow: { state: 'garage' } });
  const source = fs.readFileSync(path.join(base, 'game/game.js'), 'utf8');
  const start = source.indexOf('globalThis.PlayLinkGamepad?.createAutosave({');
  vm.runInContext(source.slice(start, source.indexOf('  });', start) + 5), env.context);
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'saved'); assert.deepEqual(store.load(), saveData);
  env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
  env.context.storage = createMemoryStorage(); const count = env.statuses.length; await env.tick(); assert.equal(env.statuses.length, count);
  assert.equal(createSaveStore(createMemoryStorage()).persist(saveData), false);
});

test('penguintrack: 30s retry commits the latest native medal record; no false saved event while storage remains unavailable', async () => {
  const env = environment(); globalSdk(env);
  const source = fs.readFileSync(path.join(root, 'game-library/web/penguintrack/js/game/storage.js'), 'utf8').replace('export default { get, set, update, remove };', '').replaceAll('export ', '');
  vm.runInContext(source + ';globalThis.nativeStorage={get,set};', env.context);
  const records = { snowy: { bestMs: 23000, medal: 'gold', awarded: null } };
  env.block(); assert.equal(env.context.nativeStorage.set('records', records), false);
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'error');
  records.snowy.medal = 'emperor'; env.context.nativeStorage.set('records', records); env.unblock();
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'saved');
  assert.deepEqual(JSON.parse(env.context.localStorage.getItem('penguintrack:records')), records);
  const count = env.statuses.filter(s => s.status === 'saved').length; await env.tick(); assert.equal(env.statuses.filter(s => s.status === 'saved').length, count);
});
