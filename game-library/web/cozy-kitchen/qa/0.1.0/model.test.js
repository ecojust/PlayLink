import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, RADIUS, SPEED, createState, step, targetFor, interact, actionLabel } from '../model.js';

const EPSILON = 0.002;
const idle = { x: 0, y: 0 };
const up = { x: 0, y: -1 };
const right = { x: 1, y: 0 };
const left = { x: -1, y: 0 };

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
  const state = createState();
  simulate(state, 2, [up, idle]);
  near(state.players[0].x, 430);
  near(state.players[0].y, station(state, 'island-a').y + station(state, 'island-a').h / 2 + RADIUS);
});

test('ingredient counters block movement from the aisle', () => {
  const state = createState();
  placePlayer(state, 0, 180, 270);
  simulate(state, 2, [up, idle]);
  near(state.players[0].y, 192 + RADIUS);
});

test('a moving chef pushes an idle chef instead of passing through', () => {
  const state = createState();
  simulate(state, 1.5, [right, idle]);
  assert.ok(state.players[1].x > 600, 'idle chef has been displaced');
  assert.ok(state.players[0].x > 530, 'moving chef continues while pushing');
  near(state.players[1].x - state.players[0].x, RADIUS * 2);
});

test('head-on movement stays separated and centered', () => {
  const state = createState();
  simulate(state, 2, [right, left]);
  near(state.players[1].x - state.players[0].x, RADIUS * 2);
  near((state.players[0].x + state.players[1].x) / 2, 500);
});

test('pushing a chef against a wall cannot overlap chefs or cross the wall', () => {
  const state = createState();
  placePlayer(state, 0, 850, 478, right);
  placePlayer(state, 1, WORLD.right - RADIUS, 478, right);
  simulate(state, 3, [right, idle]);
  near(state.players[1].x, WORLD.right - RADIUS);
  near(state.players[0].x, WORLD.right - RADIUS * 3);
});

test('pushing a chef against a worktop cannot force it into the worktop', () => {
  const state = createState();
  placePlayer(state, 0, 430, 460);
  placePlayer(state, 1, 430, 405);
  simulate(state, 3, [up, idle]);
  near(state.players[1].y, 405);
  near(state.players[0].y, 405 + RADIUS * 2);
});

test('diagonal movement covers the same distance as cardinal movement', () => {
  const cardinal = createState();
  const diagonal = createState();
  step(cardinal, 0.1, [right, idle]);
  step(diagonal, 0.1, [{ x: 1, y: -1 }, idle]);
  const distance = state => Math.hypot(state.players[0].x - 430, state.players[0].y - 478);
  near(distance(cardinal), SPEED * 0.1);
  near(distance(diagonal), distance(cardinal));
});

test('movement is independent of normal browser frame rate', () => {
  const slow = createState();
  const fast = createState();
  for (let frame = 0; frame < 12; frame++) step(slow, 1 / 30, [left, idle]);
  for (let frame = 0; frame < 48; frame++) step(fast, 1 / 120, [left, idle]);
  near(slow.players[0].x, fast.players[0].x);
  near(slow.players[0].y, fast.players[0].y);
});

test('a long stalled frame is bounded and cannot tunnel through a counter', () => {
  const state = createState();
  placePlayer(state, 0, 430, 410);
  step(state, 30, [up, idle]);
  assertValidPositions(state);
  near(state.players[0].y, 405);
  const open = createState();
  step(open, 30, [left, idle]);
  near(430 - open.players[0].x, SPEED * 0.1);
});

test('zero and negative elapsed time do not move chefs or advance tasks', () => {
  const state = createState();
  const before = structuredClone(state);
  step(state, 0, [right, up]);
  step(state, -1, [right, up]);
  assert.deepEqual(state, before);
});

test('interaction requires both proximity and facing the worktop', () => {
  const state = createState();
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
  const state = createState();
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
  const state = createState();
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
  const state = createState();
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
  const state = createState();
  placePlayer(state, 0, 180, 224);
  state.players[0].held = 'onion';
  interact(state, 0);
  assert.equal(state.players[0].held, 'onion');
  assert.equal(state.tasks.pickup, false);
});

test('garbage bin discards a held item and remains safe with empty hands', () => {
  const state = createState();
  placePlayer(state, 0, 106, 410);
  state.players[0].held = 'plate';
  assert.equal(targetFor(state, 0)?.id, 'trash');
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  interact(state, 0);
  assert.equal(state.players[0].held, null);
  assert.equal(station(state, 'trash').item, null);
});

test('cooking fixtures only hold raw items in this first-stage prototype', () => {
  for (const id of ['board-a', 'stove-a', 'sink', 'serve']) {
    const state = createState();
    const fixture = station(state, id);
    placePlayer(state, 0, fixture.x, fixture.y + fixture.h / 2 + RADIUS + 5);
    state.players[0].held = 'tomato';
    assert.equal(targetFor(state, 0)?.id, id);
    assert.match(interact(state, 0), /下一阶段/);
    assert.equal(fixture.item, 'tomato');
    interact(state, 0);
    assert.equal(state.players[0].held, 'tomato');
  }
});

test('practice tasks follow actual movement, pickup and placement', () => {
  const state = createState();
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
