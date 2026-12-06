// Exercise the shipped simulation (not a parallel mock model) without WebGL.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function runtime() {
  let code = fs.readFileSync(path.join(root, 'game-library/web/starfall/starfall.js'), 'utf8');
  const boundary = code.lastIndexOf(',gM=new lv');
  assert.ok(boundary > 0, 'pinned native model bootstrap must remain identifiable');
  code = code.slice(0, boundary) + ';globalThis.native={World:kd,EnemyAI:uf,Game:lv,generateMap:vb,Vector:I,enqueueBuild:ef,startResearch:$c,session:playLinkStarfallSession,CONFIG:K,stateFactory:playLinkStarfallState};})();';
  const values = new Map(), timers = new Map(), statuses = [];
  let serial = 0, blocked = false;
  const localStorage = { getItem: key => values.get(key) ?? null, setItem(key, text) { if (blocked) throw new Error('quota exceeded'); values.set(key, text); }, removeItem: key => values.delete(key) };
  class CustomEvent extends Event { constructor(type, options) { super(type); this.detail = options.detail; } }
  const window = new EventTarget(), document = Object.assign(new EventTarget(), { hidden: false, getElementById: () => null, documentElement: { classList: { add() {} } } });
  window.localStorage = localStorage;
  window.addEventListener('playlink:save-status', e => statuses.push(e.detail));
  const context = vm.createContext({ console, window, document, localStorage, location: { search: '' }, URLSearchParams, URL, performance, Float32Array, Int32Array, TextEncoder, TextDecoder, CustomEvent, navigator: {}, setTimeout(fn, ms) { const id = ++serial; timers.set(id, { fn, ms }); return id; }, clearTimeout: id => timers.delete(id) });
  vm.runInContext(fs.readFileSync(path.join(root, 'playlink-joystick/playlink-gamepad.js'), 'utf8'), context);
  context.PlayLinkGamepad = window.PlayLinkGamepad;
  vm.runInContext(code, context);
  const native = context.native;
  function game(seed) {
    const world = new native.World(seed);
    native.generateMap(world, { seed, startFleet: 'standard' });
    const game = Object.create(native.Game.prototype);
    Object.assign(game, { sessionState: native.stateFactory(), world, ai: new native.EnemyAI(world, 1, 1), accumulator: 0.007, running: true, controls: { groups: Array.from({ length: 10 }, () => []), stopFollow() {} }, cam: {
      focus: new native.Vector(1, 2, 3), distance: 2600, yaw: 0.6, pitch: 0.55,
      moveTo(x, y, z) { this.focus.set(x, y, z); }, orbit(x, y) { this.yaw += x; this.pitch += y; },
    } });
    return game;
  }
  return { native, game, context, values, statuses, block: () => { blocked = true; }, unblock: () => { blocked = false; }, async tick() { const [id, t] = [...timers][0]; assert.equal(t.ms, 30000); timers.delete(id); t.fn(); await new Promise(setImmediate); await new Promise(setImmediate); } };
}
const snapshot = (runtime, game) => { const value = JSON.parse(JSON.stringify(runtime.native.session.captureSession(game))); delete value.savedAt; return value; };

test('Starfall session rebuilds native pools, research, production, orders and AI; subsequent fixed steps match', () => {
  const env = runtime(), other = runtime(), a = env.game(731), b = other.game(321);
  a.world.factions[0].resources = 8000;
  assert.equal(env.native.enqueueBuild(a.world, a.world.motherships[0], 1), true);
  assert.equal(env.native.startResearch(a.world, 0, 'refining'), true);
  const friendly = a.world.ships.items.find(s => s.alive && s.team === 0 && s.cls === 1);
  friendly.order = { kind: 'attackMove', x: friendly.pos.x + 100, y: 50, z: friendly.pos.z - 150, manual: true };
  friendly.queue = [{ kind: 'guard', target: a.world.motherships[0], manual: true }];
  a.world.makeSquad(0, [friendly.id], 1);
  a.world.selection.push(friendly.id); a.controls.groups[1].push(friendly.id);
  const enemy = a.world.spawnShip(1, 1, friendly.pos.x, friendly.pos.y, friendly.pos.z + 350);
  friendly.fwd.set(0, 0, 1); enemy.fwd.set(0, 0, -1);
  const ion = a.world.spawnShip(5, 0, 0, 0, 0), heavy = a.world.spawnShip(8, 1, 0, 0, 1200);
  ion.fwd.set(0, 0, 1); heavy.fwd.set(0, 0, -1);
  const p = a.world.spawnProjectile(); p.ttl = 5; p.damage = 10; p.vel.set(1, 2, 3); p.vs = { 0: 0.75 };
  const dead = a.world.spawnProjectile(); a.world.projectiles.kill(dead.id);
  for (let i = 0; i < 100; i++) a.stepSim(env.native.CONFIG.simStep);
  const saved = env.native.session.captureSession(a);
  assert.ok(saved.simulation.attackMove.some(n => n !== 0), 'active attack-move diversion side buffer');
  assert.ok(saved.simulation.beamDwell.some(n => n > 0) && saved.world.beams.items.some(beam => beam.alive), 'active beam dwell state');
  const oldWorld = b.world, oldSelection = b.world.selection;
  assert.equal(other.native.session.restoreSession(b, saved), true);
  assert.equal(b.world, oldWorld); assert.equal(b.world.selection, oldSelection, 'controls retain the selection array');
  assert.deepEqual(snapshot(other, b), snapshot(env, a));
  assert.ok(b.world.ships.items[0].pos instanceof other.native.Vector);
  assert.ok(b.world.ships.items[0].cool instanceof Float32Array);
  for (let i = 0; i < 1800; i++) { a.stepSim(env.native.CONFIG.simStep); b.stepSim(env.native.CONFIG.simStep); }
  assert.deepEqual(snapshot(other, b), snapshot(env, a), 'production/research completion, AI timers and RNG must evolve identically');
});

test('Starfall rejects corrupt/version-mismatched sessions before mutating the battle', () => {
  const env = runtime(), game = env.game(731), initial = snapshot(env, game);
  const mutations = [s => { s.version = 99; }, s => { s.world.ships.items[0].cls = 99; }, s => { delete s.world.ships.items[0].hp; }, s => { s.world.ships.free = [0, 0]; }, s => { s.ai.home = [null, 0, 0]; }, s => { s.world.ships.items[0].order = {kind:'move'}; }, s => { s.ai.harassers = ['bad']; }, s => { s.simulation.beamTarget[0] = 0.5; }];
  for (const mutate of mutations) {
    const bad = JSON.parse(JSON.stringify(env.native.session.captureSession(game))); mutate(bad);
    assert.throws(() => env.native.session.restoreSession(game, bad), /Invalid Starfall save/);
    assert.deepEqual(snapshot(env, game), initial);
  }
});

test('Starfall SDK 30s save and explicit Continue use the native session; quota and hidden/title modes are truthful', async () => {
  const env = runtime(), game = env.game(731), tv = { started: false };
  env.native.session.installSession(game, tv);
  await env.tick(); assert.equal(env.values.size, 0);
  tv.started = true; for (let i = 0; i < 20; i++) game.stepSim(env.native.CONFIG.simStep);
  await env.tick(); assert.equal(env.statuses.at(-1).status, 'saved');
  const old = new Map(env.values); env.block(); await env.tick(); assert.equal(env.statuses.at(-1).status, 'error'); assert.deepEqual(env.values, old); env.unblock();
  const restored = env.game(321), session = env.native.session.installSession(restored, { started: false });
  assert.equal(session.hasSave, true); assert.equal(await session.load(), true); assert.equal(session.hasSave, false);
  assert.deepEqual(snapshot(env, restored), snapshot(env, game));
  assert.deepEqual(env.statuses.slice(-2).map(s => s.status), ['loading', 'loaded']);
});
