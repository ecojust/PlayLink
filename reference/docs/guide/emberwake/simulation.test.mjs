import assert from 'node:assert/strict';
import { test } from 'node:test';
import { action, createRun, DAY_LENGTH, NIGHT_GOAL, nearest, step, WORLD_RADIUS } from '../../../../game-library/web/emberwake/simulation.js';

const advance = (s, duration, input = {}) => {
  for (let i = 0; i < Math.ceil(duration * 20); i++) step(s, Math.min(.05, duration - i / 20), input);
};
function walk(s, target) {
  for (let i = 0; i < 200; i++) {
    const dx = target.x - s.player.x;
    const dz = target.z - s.player.z;
    if (Math.hypot(dx, dz) < .5) return;
    step(s, .1, { x: dx, z: dz });
  }
  assert.fail('target unreachable');
}
function stock(s, item, count) {
  const kind = { wood: 'tree', stone: 'rock', berries: 'bush' }[item];
  while (s.inventory[item] < count) {
    const closest = s.nodes.filter(n => n.kind === kind).sort((a, b) => {
      const dist = n => Math.hypot(n.x - s.player.x, n.z - s.player.z);
      return dist(a) - dist(b);
    })[0];
    assert.ok(closest);
    walk(s, closest);
    advance(s, .52);
    assert.equal(action(s, 'interact', closest.id).ok, true);
  }
}

test('seeded map and held harvesting, movement bounds, normalized diagonals', () => {
  const s = createRun(3);
  assert.deepEqual(s.nodes, createRun(3).nodes);
  assert.notDeepEqual(s.nodes, createRun(4).nodes);
  const node = nearest(s);
  assert.equal(node.kind, 'tree');
  advance(s, 2, { act: true });
  assert.equal(s.inventory.wood, 10);
  assert.equal(s.nodes.find(n => n.id === node.id), undefined);
  const xy = createRun(3);
  const x = createRun(3);
  advance(xy, 1, { x: 1, z: 1 });
  advance(x, 1, { x: 1 });
  assert.ok(Math.abs(Math.hypot(xy.player.x, xy.player.z - 2.7) - x.player.x) < .001);
  advance(xy, 15, { x: 1, z: 1 });
  assert.ok(Math.abs(Math.hypot(xy.player.x, xy.player.z) - WORLD_RADIUS) < .001);
});

test('first camp building fits from spawn across forest seeds and approach angles', () => {
  for (let seed = 0; seed < 64; seed++) {
    const s = createRun(seed);
    s.player.angle = seed * Math.PI / 16;
    s.inventory.wood = 5;
    s.inventory.stone = 3;
    assert.equal(action(s, 'tower').ok, true);
    const built = s.structures[0];
    assert.ok(s.nodes.every(n => Math.hypot(n.x - built.x, n.z - built.z) >= 1.65));
  }
});

test('crafting and construction charge once, consume inventory and require space', () => {
  const s = createRun(5);
  const initial = { ...s.inventory };
  assert.equal(action(s, 'tower').ok, false);
  assert.deepEqual(s.inventory, initial);
  stock(s, 'stone', 4);
  stock(s, 'wood', 8);
  const wood = s.inventory.wood;
  assert.equal(action(s, 'tower').ok, true);
  assert.equal(s.inventory.wood, wood - 5);
  assert.equal(s.structures.length, 1);
  stock(s, 'berries', 3);
  assert.equal(action(s, 'salve').ok, true);
  assert.equal(action(s, 'heal').ok, false);
  assert.equal(s.inventory.salve, 1);
  assert.equal(action(s, 'torch').ok, true);
  assert.equal(action(s, 'equipTorch').ok, true);
  assert.equal(s.player.torchTime, 30);
  assert.equal(s.inventory.torch, 0);
  advance(s, 2);
  assert.ok(Math.abs(s.player.torchTime - 28) < .001);
});

test('night is automatic, an undefended fire goes out and the terminal state freezes', () => {
  const s = createRun(14, { difficulty: 'hard' });
  advance(s, 6, { x: 1 });
  advance(s, DAY_LENGTH - 5);
  assert.equal(s.phase, 'night');
  advance(s, 100);
  assert.equal(s.phase, 'lost');
  assert.equal(s.fire.hp, 0);
  const frozen = structuredClone(s);
  step(s, .1, { x: 1, act: true });
  assert.equal(action(s, 'night').ok, false);
  assert.deepEqual(s, frozen);
});

test('roles use distinct skills and start with different health', () => {
  const sage = createRun(4, { role: 'sage' });
  const warden = createRun(4, { role: 'warden' });
  assert.ok(warden.player.hp > sage.player.hp);
  assert.equal(action(warden, 'skill').ok, false);
  assert.equal(action(sage, 'skill').ok, true);
  assert.equal(action(sage, 'skill').ok, false);
});

test('normal run through all five nights using harvesting, construction and combat inputs', () => {
  const s = createRun(213, { role: 'ranger' });
  const kings = new Set();
  let sawRage = false;
  for (let night = 1; night <= NIGHT_GOAL; night++) {
    assert.equal(s.day, night);
    assert.equal(s.phase, 'day');
    stock(s, 'stone', 8);
    stock(s, 'wood', 12);
    let built = false;
    for (let position = 0; position < 12 && !built; position++) {
      const angle = night * 1.25 + position * Math.PI / 6;
      walk(s, { x: 5 * Math.cos(angle), z: 5 * Math.sin(angle) });
      built = action(s, 'tower').ok;
    }
    assert.ok(built, 'build one tower per night around the camp');
    if (night === 1) {
      walk(s, { x: 1.5, z: -3 });
      assert.equal(action(s, 'shrine').ok, true);
    }
    walk(s, { x: 0, z: 1 });
    if (s.fire.hp < 85) action(s, 'interact', 'fire');
    action(s, 'night');
    assert.ok(s.notice.includes('第 ' + night + ' 夜'));
    for (let i = 0; i < 1000 && s.phase === 'night'; i++) {
      for (const enemy of s.enemies.filter(e => e.kind === 'nightlord')) {
        assert.equal(night, NIGHT_GOAL);
        kings.add(enemy.id);
        sawRage ||= enemy.enraged;
      }
      if (!s.player.skillCooldown && s.enemies.length > 1) action(s, 'skill');
      step(s, .1, { act: true, guard: true });
    }
  }
  assert.equal(s.phase, 'won');
  assert.equal(kings.size, 1);
  assert.ok(sawRage);
  assert.ok(s.kills >= 40);
  assert.ok(s.player.level >= 4);
  const frozen = structuredClone(s);
  step(s, .25, { x: -1 });
  assert.deepEqual(s, frozen);
});
