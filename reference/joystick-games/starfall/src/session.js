// Versioned simulation checkpoint for pinned Starfall f062c9b2. Rendering, audio,
// event handlers and spatial hashes are deliberately rebuilt, never serialized.
export const SESSION_KEY = 'starfall.session.v1';
const VERSION = 1;
const SHIP = 'id alive cls team bank throttle hp shield sinceHit damage order queue stance squad squadSlot target cargo harvestPhase dockedIn launchT age seed'.split(' ');
const PROJECTILE = 'id alive kind team target damage splash ttl turn seed owner vs'.split(' ');
const BEAM = 'id alive team intensity ttl width owner seed'.split(' ');
const ROCK = 'id alive radius amount amountMax variant seed'.split(' ');
const AI = 'team foe difficulty strategyT tacticalT alertT ownPower foePower ownCollectors foeHomeKnown forming rallySet pickSave'.split(' ');
const ORDER_KINDS = ['idle', 'move', 'attackMove', 'attack', 'guard', 'harvest', 'dock', 'launch', 'formUp'];
const WEAPONS = ['pulse', 'massdriver', 'plasma', 'missile', 'torpedo', 'flak', 'ion'];
const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const fields = (value, keys) => Object.fromEntries(keys.filter(key => value[key] !== undefined).map(key => [key, clone(value[key])]));
const xyz = value => [value.x, value.y, value.z];
const number = value => typeof value === 'number' && Number.isFinite(value);
const integer = value => Number.isSafeInteger(value);
function check(condition, reason) { if (!condition) throw new Error('Invalid Starfall save: ' + reason); }
function list(value, max = 100000) { check(Array.isArray(value) && value.length <= max, 'array'); return value; }
function vector(value, make) { check(list(value, 3).length === 3 && value.every(number), 'vector'); return make(...value); }
function data(value, depth = 0) {
  check(depth < 16, 'nesting');
  if (value === null || typeof value === 'boolean' || typeof value === 'string' && value.length < 2000) return;
  if (typeof value === 'number') { check(number(value), 'number'); return; }
  check(value && typeof value === 'object', 'value');
  if (Array.isArray(value)) list(value);
  for (const [key, entry] of Object.entries(value)) {
    check(!['__proto__', 'prototype', 'constructor'].includes(key), 'key');
    data(entry, depth + 1);
  }
}
function poolSnapshot(pool, kind) {
  const keys = { ships: SHIP, projectiles: PROJECTILE, beams: BEAM, asteroids: ROCK }[kind];
  const vectors = { ships: ['pos', 'vel', 'fwd', 'up'], projectiles: ['pos', 'vel'], beams: ['from', 'to'], asteroids: ['pos', 'spin', 'rot'] }[kind];
  return { count: pool.count, free: [...pool.free], items: pool.items.slice(0, pool.count).map(item => {
    const out = fields(item, keys);
    for (const key of vectors) out[key] = xyz(item[key]);
    if (kind === 'ships') out.cool = Array.from(item.cool);
    return out;
  }) };
}
export function captureSession(game) {
  const w = game.world, a = game.ai;
  const world = fields(w, ['seed', 'time', 'tick', 'gameOver', 'motherships', 'nextSquad', 'selection']);
  world.rng = w.rng.s;
  for (const kind of ['ships', 'projectiles', 'beams', 'asteroids']) world[kind] = poolSnapshot(w[kind], kind);
  world.squads = w.squads.map(s => ({ ...fields(s, ['id', 'team', 'members', 'formation', 'alive']), fwd: xyz(s.fwd), anchor: xyz(s.anchor) }));
  world.producers = [...w.producers].map(([id, p]) => [id, { shipId: p.shipId, queue: clone(p.queue), rally: p.rally ? xyz(p.rally) : null }]);
  world.factions = w.factions.map(f => ({ ...fields(f, ['team', 'resources', 'supply', 'supplyCap', 'researching']), research: [...f.research] }));
  const ai = { ...fields(a, AI), rng: a.rng.s, own: Array.from(a.own), foeCount: Array.from(a.foeCount), retreating: [...a.retreating], harassers: [...a.harassers], patrollers: [...a.patrollers], patrolIndex: [...a.patrolIndex] };
  for (const key of ['alertPos', 'home', 'foeHome', 'rally']) ai[key] = xyz(a[key]);
  ai.patrol = a.patrol.map(xyz);
  ai.waves = a.waves.map(wave => ({ ...fields(wave, ['alive', 'state', 'members', 'power', 'target', 'reissue']), centre: xyz(wave.centre), goal: xyz(wave.goal) }));
  return { version: VERSION, savedAt: Date.now(), world, ai, accumulator: game.accumulator, groups: clone(game.controls.groups), simulation: game.sessionState.capture(), camera: { focus: xyz(game.cam.focus), distance: game.cam.distance, yaw: game.cam.yaw, pitch: game.cam.pitch } };
}
function restorePool(pool, snapshot, kind) {
  check(integer(snapshot?.count) && snapshot.count >= 0 && snapshot.count <= pool.cap, 'pool size');
  check(list(snapshot.items, pool.cap).length === snapshot.count, 'pool items');
  const free = list(snapshot.free, pool.cap), freeIds = new Set(free);
  check(new Set(free).size === free.length && free.every(id => integer(id) && id >= 0 && id < snapshot.count), 'free list');
  const vectors = { ships: ['pos', 'vel', 'fwd', 'up'], projectiles: ['pos', 'vel'], beams: ['from', 'to'], asteroids: ['pos', 'spin', 'rot'] }[kind];
  const keys = { ships: SHIP, projectiles: PROJECTILE, beams: BEAM, asteroids: ROCK }[kind];
  pool.reset();
  for (let id = 0; id < snapshot.count; id++) {
    const item = pool.spawn(), raw = snapshot.items[id];
    check(raw.id === id && typeof raw.alive === 'boolean' && raw.alive === !freeIds.has(id), 'entity identity');
    for (const key of keys) {
      if (key === 'vs' && raw[key] === undefined) continue;
      check(raw[key] !== undefined && (typeof item[key] !== 'number' || number(raw[key])) && (typeof item[key] !== 'boolean' || typeof raw[key] === 'boolean'), 'entity field ' + key);
      item[key] = clone(raw[key]);
    }
    for (const key of vectors) item[key].copy(vector(raw[key], (...n) => new item[key].constructor(...n)));
    if (kind === 'ships') {
      check(integer(item.cls) && item.cls >= 0 && item.cls < 13 && integer(item.team) && item.team >= 0 && item.team < 3, 'ship class/team');
      check(ORDER_KINDS.includes(item.order?.kind) && list(item.queue, 1000).every(order => ORDER_KINDS.includes(order?.kind)), 'ship orders');
      check(list(raw.cool, 128).every(number), 'weapon cooldown'); item.cool = new Float32Array(raw.cool);
    } else if (kind === 'projectiles') check(WEAPONS.includes(item.kind), 'projectile kind');
  }
  pool.free = [...free];
}
// Build and validate a replacement using the native model factories first. Nothing
// in the active battle is changed when JSON/version/schema validation fails.
export function prepareSession(game, snapshot) {
  check(snapshot?.version === VERSION, 'version'); data(snapshot);
  const raw = snapshot.world;
  check(integer(raw?.seed) && integer(raw.rng) && number(raw.time) && raw.time >= 0 && integer(raw.tick) && raw.tick >= 0, 'world clock');
  check(raw.gameOver === null || raw.gameOver === 0 || raw.gameOver === 1, 'winner');
  const world = new game.world.constructor(raw.seed);
  const make = (...n) => new game.ai.home.constructor(...n);
  for (const kind of ['ships', 'projectiles', 'beams', 'asteroids']) restorePool(world[kind], raw[kind], kind);
  const shipId = id => integer(id) && id >= -1 && id < world.ships.count;
  for (const ship of world.ships.items) {
    for (const order of [ship.order, ...ship.queue]) {
      for (const key of ['x', 'y', 'z']) check(order[key] === undefined || number(order[key]), 'order coordinate');
      check(!['move', 'attackMove'].includes(order.kind) || ['x', 'y', 'z'].every(key => number(order[key])), 'move destination');
      check(order.target === undefined || shipId(order.target), 'order target');
      check(order.rock === undefined || integer(order.rock) && order.rock >= -1 && order.rock < world.asteroids.count, 'order rock');
      check(order.manual === undefined || typeof order.manual === 'boolean', 'order owner');
    }
  }
  for (const key of ['time', 'tick', 'gameOver', 'nextSquad']) world[key] = raw[key];
  check(integer(raw.nextSquad) && raw.nextSquad >= 0, 'next squad');
  world.rng.s = raw.rng;
  check(list(raw.motherships, 3).length === 3 && raw.motherships.every(shipId), 'motherships');
  world.motherships = [...raw.motherships];
  check(list(raw.selection, world.ships.cap).every(id => shipId(id) && id >= 0), 'selection'); world.selection = [...raw.selection];
  world.squads = list(raw.squads, world.ships.cap).map(s => {
    check(integer(s.id) && s.id >= 0 && list(s.members, world.ships.cap).every(shipId), 'squad');
    return { ...fields(s, ['id', 'team', 'members', 'formation', 'alive']), fwd: vector(s.fwd, make), anchor: vector(s.anchor, make) };
  });
  world.producers = new Map(list(raw.producers, world.ships.cap).map(([id, p]) => {
    check(shipId(id) && id >= 0 && p.shipId === id && list(p.queue, 1000).every(job => integer(job.cls) && job.cls >= 0 && job.cls < 13 && number(job.remaining) && number(job.total) && number(job.paid)), 'producer');
    return [id, { shipId: id, queue: clone(p.queue), rally: p.rally ? vector(p.rally, make) : null }];
  }));
  check(list(raw.factions, 3).length === 3, 'factions');
  world.factions = raw.factions.map((f, team) => {
    check(f.team === team && number(f.resources) && number(f.supply) && number(f.supplyCap) && list(f.research, 100).every(id => typeof id === 'string'), 'faction');
    return { ...fields(f, ['team', 'resources', 'supply', 'supplyCap', 'researching']), research: new Set(f.research) };
  });
  const savedAI = snapshot.ai;
  check(savedAI?.team === 1 && savedAI.foe === 0 && [0, 1, 2].includes(savedAI.difficulty) && integer(savedAI.rng), 'AI');
  const ai = new game.ai.constructor(world, savedAI.team, savedAI.difficulty);
  for (const key of AI) check(typeof savedAI[key] === typeof ai[key] && (typeof ai[key] !== 'number' || number(savedAI[key])), 'AI field');
  Object.assign(ai, fields(savedAI, AI)); ai.rng.s = savedAI.rng;
  for (const key of ['alertPos', 'home', 'foeHome', 'rally']) ai[key].copy(vector(savedAI[key], make));
  for (const key of ['own', 'foeCount']) { check(list(savedAI[key], 13).length === 13 && savedAI[key].every(integer), 'AI counts'); ai[key].set(savedAI[key]); }
  for (const key of ['harassers', 'patrollers']) {
    check(list(savedAI[key], world.ships.cap).every(id => shipId(id) && id >= 0), 'AI ship list'); ai[key] = [...savedAI[key]];
  }
  check(list(savedAI.patrolIndex, world.ships.cap).every(i => integer(i) && i >= 0 && i < savedAI.patrol.length), 'patrol index');
  ai.patrolIndex = [...savedAI.patrolIndex];
  check(list(savedAI.retreating, world.ships.cap).every(id => shipId(id) && id >= 0), 'retreating ship'); ai.retreating = new Set(savedAI.retreating);
  ai.patrol = list(savedAI.patrol, 100).map(p => vector(p, make));
  ai.waves = list(savedAI.waves, world.ships.cap).map(wave => { check(list(wave.members, world.ships.cap).every(id => shipId(id) && id >= 0) && shipId(wave.target) && number(wave.power) && number(wave.reissue) && ['forming', 'attacking', 'defending'].includes(wave.state), 'AI wave'); return ({ ...fields(wave, ['alive', 'state', 'members', 'power', 'target', 'reissue']), centre: vector(wave.centre, make), goal: vector(wave.goal, make) }); });
  check(number(snapshot.accumulator) && snapshot.accumulator >= 0 && snapshot.accumulator < 1, 'step accumulator');
  check(list(snapshot.groups, 10).length === 10 && snapshot.groups.every(group => list(group, world.ships.cap).every(shipId)), 'control groups');
  vector(snapshot.camera?.focus, make);
  check(['distance', 'yaw', 'pitch'].every(key => number(snapshot.camera[key])) && snapshot.camera.distance > 0, 'camera');
  game.sessionState.validate(snapshot.simulation);
  world.rebuildHash();
  return { world, ai, snapshot };
}
export function restoreSession(game, snapshot) {
  const ready = prepareSession(game, snapshot);
  // UI/render components retain the World object's identity.
  for (const key of ['ships', 'projectiles', 'beams', 'asteroids', 'squads', 'producers', 'factions', 'time', 'tick', 'rng', 'seed', 'gameOver', 'motherships', 'nextSquad']) game.world[key] = ready.world[key];
  game.sessionState.restore(snapshot.simulation);
  game.world.selection.splice(0, game.world.selection.length, ...ready.world.selection);
  game.world.rebuildHash(); game.ai = ready.ai; game.accumulator = snapshot.accumulator;
  game.controls.groups = clone(snapshot.groups); game.controls.stopFollow?.();
  const camera = snapshot.camera;
  game.cam.moveTo(...camera.focus, true); game.cam.distance = camera.distance;
  game.cam.orbit(camera.yaw - game.cam.yaw, camera.pitch - game.cam.pitch);
  game.last = performance.now();
  return true;
}
export function readSession() {
  try {
    const text = localStorage.getItem(SESSION_KEY);
    if (!text || text.length > 20 * 1024 * 1024) return null;
    const value = JSON.parse(text);
    return value?.version === VERSION && integer(value.world?.seed) ? value : null;
  } catch { return null; }
}
export function installSession(game, tv) {
  const params = new URLSearchParams(location.search);
  const allowed = !['capture', 'ship', 'scenario', 'nosave'].some(key => params.has(key));
  let pending = allowed ? readSession() : null;
  const autosave = globalThis.PlayLinkGamepad?.createAutosave({
    gameId: 'starfall',
    ready: () => allowed && game.running && !document.hidden && tv.started && game.world.gameOver === null,
    capture: () => captureSession(game),
    persist: snapshot => { localStorage.setItem(SESSION_KEY, JSON.stringify(snapshot)); return true; },
    read: () => pending,
    restore: snapshot => { restoreSession(game, snapshot); pending = null; },
  });
  return {
    get hasSave() { return pending !== null; },
    async load() { return autosave ? autosave.load() : false; },
    save: () => autosave?.saveNow(),
    discard() { localStorage.removeItem(SESSION_KEY); pending = null; },
  };
}
