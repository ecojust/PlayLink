import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, RADIUS, SPEED, CHOP_TIME, COOK_TIME, WASH_TIME, ROUND_TIME, PLATE_COUNT, createState, start, step, targetFor, interact, actionLabel, workLabel } from '../model.js';

const EPSILON = 0.002;
const idle = { x: 0, y: 0 };
const up = { x: 0, y: -1 };
const right = { x: 1, y: 0 };
const left = { x: -1, y: 0 };
const working = { x: 0, y: 0, work: true };

function playingState() {
  const state = createState();
  start(state);
  return state;
}

function near(actual, expected, tolerance = EPSILON) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`);
}

function station(state, id) {
  const result = state.stations.find(s => s.id === id);
  assert.ok(result, `fixture station ${id} exists`);
  return result;
}

function placePlayer(state, index, x, y, facing = up) {
  Object.assign(state.players[index], { x, y, facing });
}

function assertValidPositions(state) {
  for (const [index, p] of state.players.entries()) {
    assert.ok(p.x >= WORLD.left + RADIUS - EPSILON && p.x <= WORLD.right - RADIUS + EPSILON, `player ${index} stays inside horizontal bounds`);
    assert.ok(p.y >= WORLD.top + RADIUS - EPSILON && p.y <= WORLD.bottom - RADIUS + EPSILON, `player ${index} stays inside vertical bounds`);
    for (const s of state.stations) {
      const closestX = Math.max(s.x - s.w / 2, Math.min(s.x + s.w / 2, p.x));
      const closestY = Math.max(s.y - s.h / 2, Math.min(s.y + s.h / 2, p.y));
      assert.ok(Math.hypot(p.x - closestX, p.y - closestY) >= RADIUS - EPSILON, `player ${index} does not penetrate ${s.id}`);
    }
  }
  const [a, b] = state.players;
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= RADIUS * 2 - EPSILON, 'players do not overlap');
}

function simulate(state, seconds, inputs, validate = true) {
  const frames = Math.ceil(seconds * 60);
  for (let frame = 0; frame < frames; frame++) {
    step(state, seconds / frames, inputs);
    if (validate) assertValidPositions(state);
  }
}

test('initial chefs are inside the kitchen and clear of fixtures and each other', () => {
  assertValidPositions(createState());
});

test('movement reaches a worktop and stops at its solid edge', () => {
  const state = playingState();
  simulate(state, 2, [up, idle]);
  near(state.players[0].x, 430);
  near(state.players[0].y, station(state, 'island-a').y + station(state, 'island-a').h / 2 + RADIUS);
});

test('ingredient counters block movement from the aisle', () => {
  const state = playingState();
  placePlayer(state, 0, 180, 270);
  simulate(state, 2, [up, idle]);
  near(state.players[0].y, 192 + RADIUS);
});

test('a moving chef pushes an idle chef instead of passing through', () => {
  const state = playingState();
  simulate(state, 1.5, [right, idle]);
  assert.ok(state.players[1].x > 600, 'idle chef has been displaced');
  assert.ok(state.players[0].x > 530, 'moving chef continues while pushing');
  near(state.players[1].x - state.players[0].x, RADIUS * 2);
});

test('head-on movement stays separated and centered', () => {
  const state = playingState();
  simulate(state, 2, [right, left]);
  near(state.players[1].x - state.players[0].x, RADIUS * 2);
  near((state.players[0].x + state.players[1].x) / 2, 500);
});

test('pushing a chef against a wall cannot overlap chefs or cross the wall', () => {
  const state = playingState();
  placePlayer(state, 0, 850, 478, right);
  placePlayer(state, 1, WORLD.right - RADIUS, 478, right);
  simulate(state, 3, [right, idle]);
  near(state.players[1].x, WORLD.right - RADIUS);
  near(state.players[0].x, WORLD.right - RADIUS * 3);
});

test('pushing a chef against a worktop cannot force it into the worktop', () => {
  const state = playingState();
  placePlayer(state, 0, 430, 460);
  placePlayer(state, 1, 430, 405);
  simulate(state, 3, [up, idle]);
  near(state.players[1].y, 405);
  near(state.players[0].y, 405 + RADIUS * 2);
});

test('diagonal movement covers the same distance as cardinal movement', () => {
  const cardinal = playingState();
  const diagonal = playingState();
  step(cardinal, 0.1, [right, idle]);
  step(diagonal, 0.1, [{ x: 1, y: -1 }, idle]);
  const distance = state => Math.hypot(state.players[0].x - 430, state.players[0].y - 478);
  near(distance(cardinal), SPEED * 0.1);
  near(distance(diagonal), distance(cardinal));
});

test('movement is independent of normal browser frame rate', () => {
  const slow = playingState();
  const fast = playingState();
  for (let frame = 0; frame < 12; frame++) step(slow, 1 / 30, [left, idle]);
  for (let frame = 0; frame < 48; frame++) step(fast, 1 / 120, [left, idle]);
  near(slow.players[0].x, fast.players[0].x);
  near(slow.players[0].y, fast.players[0].y);
});

test('a long stalled frame is bounded and cannot tunnel through a counter', () => {
  const state = playingState();
  placePlayer(state, 0, 430, 410);
  step(state, 30, [up, idle]);
  assertValidPositions(state);
  near(state.players[0].y, 405);
  const open = playingState();
  step(open, 30, [left, idle]);
  near(430 - open.players[0].x, SPEED * 0.1);
});

test('zero and negative elapsed time do not move chefs or advance tasks', () => {
  const state = playingState();
  const before = structuredClone(state);
  step(state, 0, [right, up]);
  step(state, -1, [right, up]);
  assert.deepEqual(state, before);
});

test('interaction requires both proximity and facing the worktop', () => {
  const state = playingState();
  placePlayer(state, 0, 180, 250);
  assert.equal(targetFor(state, 0), null);
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  placePlayer(state, 0, 180, 224, { x: 0, y: 1 });
  assert.equal(targetFor(state, 0), null);
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  placePlayer(state, 0, 180, 224);
  assert.equal(targetFor(state, 0)?.id, 'tomatoes');
  interact(state, 0);
  assert.equal(state.players[0].held, 'tomato');
});

test('a source item can be carried, placed, and picked back up with one owner', () => {
  const state = playingState();
  placePlayer(state, 0, 180, 224);
  interact(state, 0);
  assert.equal(state.players[0].held, 'tomato');
  placePlayer(state, 0, 430, 410);
  assert.match(actionLabel(state, 0), /放下番茄/);
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assert.equal(station(state, 'island-a').item, 'tomato');
  assert.match(actionLabel(state, 0), /拿取番茄/);
  interact(state, 0);
  assert.equal(state.players[0].held, 'tomato');
  assert.equal(station(state, 'island-a').item, null);
});

test('two chefs requesting the same item in one frame cannot duplicate it', () => {
  const state = playingState();
  placePlayer(state, 0, 410, 410);
  placePlayer(state, 1, 450, 410);
  station(state, 'island-a').item = 'onion';
  assert.equal(targetFor(state, 0)?.id, 'island-a');
  assert.equal(targetFor(state, 1)?.id, 'island-a');
  interact(state, 0);
  interact(state, 1);
  assert.equal(state.players[0].held, 'onion');
  assert.equal(state.players[1].held, null);
  assert.equal(station(state, 'island-a').item, null);
});

test('an occupied worktop refuses an implicit swap and preserves both items', () => {
  const state = playingState();
  placePlayer(state, 0, 430, 410);
  state.players[0].held = 'tomato';
  station(state, 'island-a').item = 'onion';
  assert.match(actionLabel(state, 0), /占用/);
  interact(state, 0);
  assert.equal(state.players[0].held, 'tomato');
  assert.equal(station(state, 'island-a').item, 'onion');
  assert.equal(state.tasks.place, false);
});

test('a source refuses pickup while hands are occupied', () => {
  const state = playingState();
  placePlayer(state, 0, 180, 224);
  state.players[0].held = 'onion';
  interact(state, 0);
  assert.equal(state.players[0].held, 'onion');
  assert.equal(state.tasks.pickup, false);
});

test('garbage bin discards a held item and remains safe with empty hands', () => {
  const state = playingState();
  placePlayer(state, 0, 106, 410);
  state.players[0].held = 'tomato';
  assert.equal(targetFor(state, 0)?.id, 'trash');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assert.equal(station(state, 'trash').item, null);
});

test('practice tasks follow actual movement, pickup and placement', () => {
  const state = playingState();
  assert.deepEqual(state.tasks, { move: false, pickup: false, place: false });
  simulate(state, 0.7, [left, idle]);
  assert.equal(state.tasks.move, true);
  assert.equal(state.tasks.pickup, false);
  placePlayer(state, 0, 180, 224);
  interact(state, 0);
  assert.deepEqual(state.tasks, { move: true, pickup: true, place: false });
  placePlayer(state, 0, 430, 410);
  interact(state, 0);
  assert.deepEqual(state.tasks, { move: true, pickup: true, place: true });
});

test('creating a new session restores tasks, players and worktops without shared state', () => {
  const previous = createState();
  previous.players[0].x = 200;
  previous.players[0].facing.x = 1;
  previous.players[0].held = 'onion';
  previous.players[0].distance = 120;
  previous.tasks.move = true;
  previous.tasks.pickup = true;
  station(previous, 'island-a').item = 'tomato';
  const reset = createState();
  assert.deepEqual(reset.tasks, { move: false, pickup: false, place: false });
  assert.equal(reset.players[0].x, 430);
  assert.equal(reset.players[0].held, null);
  assert.equal(reset.players[0].distance, 0);
  assert.deepEqual(reset.players[0].facing, up);
  assert.ok(reset.stations.every(s => s.item === null));
  assertValidPositions(reset);
});

function approach(state, id, index = 0) {
  const s = station(state, id);
  placePlayer(state, index, s.x, s.y + s.h / 2 + RADIUS + 5);
  assert.equal(targetFor(state, index)?.id, id, `chef faces ${id}`);
}

function advance(state, seconds, inputs = [idle, idle]) {
  const frames = Math.ceil(seconds * 60);
  for (let i = 0; i < frames; i++) step(state, seconds / frames, inputs);
}

function plateCount(state) {
  const hasPlate = item => item === 'plate' || item === 'dirty-plate' || item?.startsWith('dish-');
  return state.cleanPlates + state.dirtyPlates + state.plateReturns.length
    + state.players.filter(p => hasPlate(p.held)).length
    + state.stations.filter(s => hasPlate(s.item)).length;
}

function assertPlateConservation(state) {
  assert.equal(plateCount(state), PLATE_COUNT, 'every plate is accounted for');
}

function cookSoup(state, recipe = 'tomato', stove = 'stove-a') {
  for (let i = 0; i < 2; i++) {
    approach(state, recipe === 'tomato' ? 'tomatoes' : 'onions');
    interact(state, 0);
    assert.equal(state.players[0].held, recipe);
    approach(state, 'board-a');
    interact(state, 0);
    assert.equal(workLabel(state, 0), recipe === 'tomato' ? '切番茄' : '切洋葱');
    advance(state, CHOP_TIME, [working, idle]);
    assert.equal(station(state, 'board-a').item, `chopped-${recipe}`);
    interact(state, 0);
    approach(state, stove);
    interact(state, 0);
    assert.equal(state.players[0].held, null);
  }
  advance(state, COOK_TIME);
  assert.equal(station(state, stove).pot.ready, true);
  assertPlateConservation(state);
}

function plateSoup(state, stove = 'stove-a') {
  approach(state, 'plates');
  interact(state, 0);
  assert.equal(state.players[0].held, 'plate');
  approach(state, stove);
  interact(state, 0);
  assert.match(state.players[0].held, /^dish-/);
  assertPlateConservation(state);
}

function serveSoup(state) {
  approach(state, 'serve');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assertPlateConservation(state);
}

test('a round starts ready and advances only after start, with all cooking resources initialized', () => {
  const state = createState();
  const before = structuredClone(state);
  step(state, 0.1, [right, working]);
  interact(state, 0);
  assert.deepEqual(state, before);
  assert.equal(state.status, 'ready');
  assert.equal(state.timeLeft, ROUND_TIME);
  assert.deepEqual(state.orders.map(o => [o.recipe, o.remaining, o.total]), [['tomato', 75, 75], ['onion', 110, 110], ['tomato', 140, 140]]);
  assert.equal(state.cleanPlates, PLATE_COUNT);
  assert.equal(state.dirtyPlates, 0);
  assert.deepEqual(station(state, 'stove-a').pot, { recipe: null, count: 0, progress: 0, ready: false });
  start(state);
  assert.equal(state.status, 'playing');
  const eventId = state.eventId;
  start(state);
  assert.equal(state.eventId, eventId, 'start is idempotent');
  step(state, 0.1, [right, idle]);
  near(state.timeLeft, ROUND_TIME - 0.1);
  assert.ok(state.players[0].x > before.players[0].x);
});

test('a complete tomato order goes through chopping, cooking, plating, service, return and washing', () => {
  const state = playingState();
  const firstOrderId = state.orders[0].id;
  cookSoup(state);
  plateSoup(state);
  assert.equal(state.players[0].held, 'dish-tomato');
  assert.deepEqual(station(state, 'stove-a').pot, { recipe: null, count: 0, progress: 0, ready: false });
  serveSoup(state);
  assert.equal(state.served, 1);
  assert.equal(state.score, 133);
  assert.equal(state.orders.length, 3);
  assert.ok(state.orders.every(o => o.id !== firstOrderId));
  assert.equal(state.orders.at(-1).recipe, 'onion');
  assert.deepEqual(state.plateReturns, [4]);
  advance(state, 3.9);
  assert.equal(state.dirtyPlates, 0);
  assertPlateConservation(state);
  advance(state, 0.1);
  assert.equal(state.dirtyPlates, 1);
  assert.deepEqual(state.plateReturns, []);
  approach(state, 'returns');
  interact(state, 0);
  assert.equal(state.players[0].held, 'dirty-plate');
  assert.equal(state.dirtyPlates, 0);
  approach(state, 'sink');
  interact(state, 0);
  assert.equal(workLabel(state, 0), '清洗盘子');
  advance(state, WASH_TIME - 0.1, [working, idle]);
  assert.equal(station(state, 'sink').item, 'dirty-plate');
  advance(state, 0.1, [working, idle]);
  assert.equal(station(state, 'sink').item, 'plate');
  assert.equal(workLabel(state, 0), null);
  interact(state, 0);
  approach(state, 'plates');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assert.equal(state.cleanPlates, PLATE_COUNT);
  assertPlateConservation(state);
});

test('onion soup uses its matching order and produces the matching plated dish', () => {
  const state = playingState();
  const orderId = state.orders[1].id;
  cookSoup(state, 'onion', 'stove-b');
  plateSoup(state, 'stove-b');
  assert.equal(state.players[0].held, 'dish-onion');
  serveSoup(state);
  assert.equal(state.served, 1);
  assert.ok(!state.orders.some(o => o.id === orderId));
  assert.equal(state.orders[0].recipe, 'tomato');
});

test('a raw ingredient cannot skip chopping or be submitted as a dish', () => {
  const state = playingState();
  approach(state, 'tomatoes');
  interact(state, 0);
  for (const id of ['stove-a', 'sink', 'serve', 'plates', 'returns']) {
    approach(state, id);
    interact(state, 0);
    assert.equal(state.players[0].held, 'tomato', `${id} refuses the raw item`);
    assert.equal(station(state, id).item, null);
  }
  assert.equal(station(state, 'stove-a').pot.count, 0);
  assert.equal(state.served, 0);
  assert.equal(state.score, 0);
  assertPlateConservation(state);
});

test('a pot requires two chopped ingredients of the same recipe and full cooking time', () => {
  const state = playingState();
  approach(state, 'stove-a');
  state.players[0].held = 'chopped-tomato';
  interact(state, 0);
  advance(state, COOK_TIME + 1);
  assert.equal(station(state, 'stove-a').pot.progress, 0);
  assert.equal(station(state, 'stove-a').pot.ready, false);
  state.players[0].held = 'chopped-onion';
  interact(state, 0);
  assert.equal(state.players[0].held, 'chopped-onion');
  assert.equal(station(state, 'stove-a').pot.count, 1);
  state.players[0].held = 'chopped-tomato';
  interact(state, 0);
  advance(state, COOK_TIME - 0.1);
  assert.equal(station(state, 'stove-a').pot.ready, false);
  state.cleanPlates -= 1;
  state.players[0].held = 'plate';
  interact(state, 0);
  assert.equal(state.players[0].held, 'plate', 'cannot plate partially cooked soup');
  advance(state, 0.1);
  assert.equal(station(state, 'stove-a').pot.ready, true);
  interact(state, 0);
  assert.equal(state.players[0].held, 'dish-tomato');
  assertPlateConservation(state);
});

test('ready soup requires a clean plate and cannot be taken empty-handed or with a dirty plate', () => {
  const state = playingState();
  cookSoup(state);
  approach(state, 'stove-a');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assert.equal(station(state, 'stove-a').pot.ready, true);
  state.cleanPlates -= 1;
  state.players[0].held = 'dirty-plate';
  interact(state, 0);
  assert.equal(state.players[0].held, 'dirty-plate');
  assert.equal(station(state, 'stove-a').pot.ready, true);
  assertPlateConservation(state);
});

test('two chefs chopping the same ingredient work at one shared speed', () => {
  const state = playingState();
  const board = station(state, 'board-a');
  board.item = 'onion';
  placePlayer(state, 0, 330, 410);
  placePlayer(state, 1, 370, 410);
  assert.equal(targetFor(state, 0), board);
  assert.equal(targetFor(state, 1), board);
  advance(state, 1, [working, working]);
  near(board.progress, 1);
  assert.equal(board.item, 'onion');
  advance(state, 1.9, [working, working]);
  assert.equal(board.item, 'onion');
  advance(state, 0.1, [working, working]);
  assert.equal(board.item, 'chopped-onion');
  assert.equal(board.progress, 0);
});

test('releasing the work key pauses chopping; taking the item resets partial progress', () => {
  const state = playingState();
  const board = station(state, 'board-a');
  board.item = 'tomato';
  approach(state, 'board-a');
  advance(state, 1, [working, idle]);
  advance(state, 2);
  near(board.progress, 1);
  assert.equal(board.item, 'tomato');
  interact(state, 0);
  assert.equal(state.players[0].held, 'tomato');
  assert.equal(board.progress, 0);
  assert.equal(workLabel(state, 0), null);
  advance(state, 2, [working, idle]);
  assert.equal(board.item, null);
  interact(state, 0);
  advance(state, 2, [working, idle]);
  assert.equal(board.item, 'tomato', 'a replacement item cannot inherit old work');
  advance(state, 1, [working, idle]);
  assert.equal(board.item, 'chopped-tomato');
});

test('moving away, facing away or holding an item prevents station work', () => {
  const state = playingState();
  const board = station(state, 'board-a');
  board.item = 'tomato';
  approach(state, 'board-a');
  state.players[0].facing = { x: 0, y: 1 };
  advance(state, 1, [working, idle]);
  near(board.progress, 0);
  placePlayer(state, 0, 350, 478);
  advance(state, 1, [working, idle]);
  near(board.progress, 0);
  approach(state, 'board-a');
  state.players[0].held = 'onion';
  advance(state, 1, [working, idle]);
  near(board.progress, 0);
});

test('cleaning requires a dirty plate and partial washing cannot transfer to another plate', () => {
  const state = playingState();
  const sink = station(state, 'sink');
  approach(state, 'plates');
  interact(state, 0);
  approach(state, 'sink');
  interact(state, 0);
  assert.equal(state.players[0].held, 'plate');
  assert.equal(sink.item, null);
  state.players[0].held = 'dirty-plate';
  interact(state, 0);
  advance(state, 1, [working, idle]);
  near(sink.progress, 1);
  interact(state, 0);
  assert.equal(state.players[0].held, 'dirty-plate');
  assert.equal(sink.progress, 0);
  interact(state, 0);
  advance(state, WASH_TIME, [working, idle]);
  assert.equal(sink.item, 'plate');
  assertPlateConservation(state);
});

test('an unmatched or expired order refuses service without losing the dish', () => {
  const state = playingState();
  state.cleanPlates -= 1;
  state.players[0].held = 'dish-onion';
  state.orders = state.orders.filter(o => o.recipe === 'tomato');
  approach(state, 'serve');
  const before = structuredClone(state);
  interact(state, 0);
  assert.deepEqual(state, before);
  state.orders.push({ id: 99, recipe: 'onion', remaining: 0, total: 75 });
  interact(state, 0);
  assert.equal(state.players[0].held, 'dish-onion');
  assert.equal(state.served, 0);
  assert.deepEqual(state.plateReturns, []);
  assertPlateConservation(state);
});

test('order expiration penalizes once, preserves the other cards and appends a fresh order', () => {
  const state = playingState();
  state.score = 35;
  state.orders[0].remaining = 0.05;
  const survivingIds = state.orders.slice(1).map(o => o.id);
  advance(state, 0.1);
  assert.equal(state.missed, 1);
  assert.equal(state.score, 15);
  assert.equal(state.orders.length, 3);
  assert.deepEqual(state.orders.slice(0, 2).map(o => o.id), survivingIds);
  assert.equal(state.orders.at(-1).id, 4);
  state.orders[0].remaining = 0.05;
  advance(state, 0.1);
  assert.equal(state.missed, 2);
  assert.equal(state.score, 0);
  advance(state, 0.1);
  assert.equal(state.missed, 2);
});

test('service tips are bounded at 40 and reward remaining patience', () => {
  for (const [remaining, expected] of [[75, 140], [37.5, 120], [0.01, 100]]) {
    const state = playingState();
    state.orders[0].remaining = remaining;
    state.cleanPlates -= 1;
    state.players[0].held = 'dish-tomato';
    approach(state, 'serve');
    interact(state, 0);
    assert.equal(state.score, expected);
    assertPlateConservation(state);
  }
});

test('both plates can be consumed and the third soup stays blocked until a returned plate is washed', () => {
  const state = playingState();
  for (const recipe of ['tomato', 'onion']) {
    cookSoup(state, recipe);
    plateSoup(state);
    serveSoup(state);
  }
  cookSoup(state);
  assert.equal(state.cleanPlates, 0);
  approach(state, 'plates');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  approach(state, 'stove-a');
  interact(state, 0);
  assert.equal(station(state, 'stove-a').pot.ready, true);
  assert.equal(state.players[0].held, null);
  assert.equal(state.dirtyPlates, 2);
  approach(state, 'returns');
  interact(state, 0);
  approach(state, 'sink');
  interact(state, 0);
  advance(state, WASH_TIME, [working, idle]);
  interact(state, 0);
  approach(state, 'stove-a');
  interact(state, 0);
  assert.equal(state.players[0].held, 'dish-tomato');
  serveSoup(state);
  assert.equal(state.served, 3);
  assertPlateConservation(state);
});

test('simultaneous attempts at the final plate cannot duplicate it', () => {
  const state = playingState();
  state.cleanPlates -= 1;
  station(state, 'island-a').item = 'plate';
  placePlayer(state, 0, 320, 216);
  placePlayer(state, 1, 360, 216);
  assert.equal(targetFor(state, 0)?.id, 'plates');
  assert.equal(targetFor(state, 1)?.id, 'plates');
  interact(state, 0);
  interact(state, 1);
  assert.equal(state.players[0].held, 'plate');
  assert.equal(state.players[1].held, null);
  assert.equal(state.cleanPlates, 0);
  assertPlateConservation(state);
});

test('a discarded dish leaves a dirty plate and neither kind of empty plate can be thrown away', () => {
  const state = playingState();
  state.cleanPlates -= 1;
  state.players[0].held = 'dish-tomato';
  approach(state, 'trash');
  interact(state, 0);
  assert.equal(state.players[0].held, 'dirty-plate');
  assertPlateConservation(state);
  interact(state, 0);
  assert.equal(state.players[0].held, 'dirty-plate');
  state.players[0].held = 'plate';
  interact(state, 0);
  assert.equal(state.players[0].held, 'plate');
  assertPlateConservation(state);
});

test('the 180-second deadline freezes movement, work, orders, returns and interactions', () => {
  const state = playingState();
  advance(state, ROUND_TIME - 0.05);
  assert.equal(state.status, 'playing');
  near(state.timeLeft, 0.05);
  advance(state, 0.1);
  assert.equal(state.status, 'ended');
  assert.equal(state.timeLeft, 0);
  const final = structuredClone(state);
  step(state, 10, [right, working]);
  interact(state, 0);
  start(state);
  assert.deepEqual(state, final);
});

test('completion events fire once and a fresh round resets all cooking resources', () => {
  const state = playingState();
  station(state, 'board-a').item = 'tomato';
  approach(state, 'board-a');
  const initialEventId = state.eventId;
  advance(state, CHOP_TIME, [working, idle]);
  assert.equal(state.eventId, initialEventId + 1);
  assert.match(state.event, /准备好了/);
  advance(state, CHOP_TIME, [working, idle]);
  assert.equal(state.eventId, initialEventId + 1);
  state.score = 200;
  state.served = 2;
  state.missed = 1;
  state.cleanPlates = 0;
  state.dirtyPlates = 1;
  state.plateReturns.push(2);
  const reset = createState();
  assert.equal(reset.status, 'ready');
  assert.equal(reset.timeLeft, ROUND_TIME);
  assert.equal(reset.score, 0);
  assert.equal(reset.served, 0);
  assert.equal(reset.missed, 0);
  assert.equal(reset.eventId, 0);
  assert.equal(reset.nextOrderId, 4);
  assert.equal(reset.cleanPlates, PLATE_COUNT);
  assert.equal(reset.dirtyPlates, 0);
  assert.deepEqual(reset.plateReturns, []);
  assert.ok(reset.stations.every(s => s.item === null && s.progress === 0));
  assertPlateConservation(reset);
});
