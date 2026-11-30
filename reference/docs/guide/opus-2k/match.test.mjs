// Run from any directory with: node --test reference/docs/guide/opus-2k/match.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMatch,
  stepMatch,
  cancelMatchInput,
  shotMeter,
  choosePass,
  RIM_X
} from '../../../../game-library/web/opus-2k/match.js';

const frame = (s, ...inputs) => stepMatch(s, 1 / 60, inputs);
function ready(options = {}) {
  const s = createMatch(options);
  while (s.phase === 'inbound') frame(s);
  return s;
}
function isolate(s) {
  for (const p of s.players.slice(5)) {
    p.x = -11.5;
    p.z = p.slot * 1.7 - 3.4;
    p.cooldown = 100;
  }
}
function until(s, test, max = 240) {
  for (let i = 0; i < max && !test(); i++) frame(s);
  assert.ok(test(), 'expected event within ' + max + ' frames');
}
function setShot(s, x, z = 0, seed = 0) {
  isolate(s);
  const p = s.players[s.ball.owner];
  p.x = x;
  p.z = z;
  p.facing = Math.PI / 2;
  stepMatch(s, 0.661, [{ shoot: true }]);
  assert.equal(shotMeter(s).active, true);
  assert.ok(Math.abs(shotMeter(s).value - shotMeter(s).ideal) < 0.03);
  s.rng = seed;
  frame(s, { shoot: false, sprint: true });
  assert.equal(s.ball.mode, 'shot');
}
test('full court five per side; player two has independent world-axis movement', () => {
  const s = ready({ twoPlayer: true });
  assert.deepEqual(s.controlled, [0, 5]);
  assert.equal(new Set(s.players.map((p) => p.role)).size, 5);
  const before = s.players.map((p) => p.z);
  stepMatch(s, 0.2, [
    { z: 1, sprint: true },
    { z: -1, sprint: true }
  ]);
  assert.ok(s.players[0].z > before[0] + 0.4);
  assert.ok(s.players[5].z < before[5] - 0.4);
  assert.ok(s.players[0].stamina < 1);
  assert.deepEqual(createMatch().controlled, [0, -1]);
});
test('directional pass, receiving-player control and defender switching', () => {
  const s = ready({ twoPlayer: true });
  isolate(s);
  const to = choosePass(s, 0, { z: 1 });
  frame(s, { passPressed: true, z: 1 }, { passPressed: true });
  assert.equal(s.ball.mode, 'pass');
  assert.notEqual(s.controlled[1], 5);
  until(s, () => s.ball.mode === 'held');
  assert.equal(s.ball.owner, to);
  assert.equal(s.controlled[0], to);
  assert.equal(s.stats[0].passes, 1);
  assert.equal(s.assist.passer, 0);
});
test('timed jumper counts 3 or 2, dunk on a close sprint; no score until basket', () => {
  for (const [x, pts, kind] of [
    [RIM_X - 7, 3, 'shoot'],
    [RIM_X - 4, 2, 'shoot'],
    [RIM_X - 1, 2, 'dunk']
  ]) {
    const s = ready();
    setShot(s, x);
    assert.equal(s.ball.flight.points, pts);
    assert.equal(s.players[0].action, kind);
    assert.deepEqual(s.score, [0, 0]);
    until(s, () => s.phase === 'inbound');
    assert.deepEqual(s.score, [pts, 0]);
    assert.equal(s.shotClock, 24);
    assert.equal(s.ball.owner, 5);
    assert.equal(s.stats[0].fgm, 1);
    assert.equal(s.stats[0].threes, Number(pts === 3));
    assert.equal(s.stats[0].dunks, Number(kind === 'dunk'));
  }
});
test('a successful pass leading to a basket credits the assist only once', () => {
  const s = ready();
  isolate(s);
  frame(s, { pass: true });
  until(s, () => s.ball.mode === 'held');
  assert.equal(s.stats[0].passes, 1);
  setShot(s, RIM_X - 2.6);
  until(s, () => s.phase === 'inbound');
  assert.equal(s.stats[0].assists, 1);
});
test('crossover burst, backward step and stealing need distinct presses', () => {
  const s = ready({ twoPlayer: true });
  const p = s.players[0];
  p.cooldown = 0;
  frame(s, { movePressed: true, z: 1 });
  assert.equal(p.action, 'cross');
  stepMatch(s, 0.9, [{}, {}]);
  const x = p.x;
  frame(s, { backPressed: true });
  stepMatch(s, 0.22);
  assert.equal(p.action, 'stepback');
  assert.ok(p.x < x - 0.4);
  const defender = s.players[s.controlled[1]];
  p.x = -9;
  p.z = 0;
  p.boost = 0;
  defender.x = -8.45;
  defender.z = 0;
  defender.cooldown = 0;
  s.rng = 0;
  frame(s, {}, { movePressed: true });
  assert.equal(s.ball.owner, defender.id);
  assert.equal(s.stats[1].steals, 1);
  assert.equal(s.stats[0].turnovers, 1);
});
test('a timed block prevents scoring and a defensive rebound grants 24 seconds', () => {
  const s = ready({ twoPlayer: true });
  setShot(s, 8);
  const p = s.players[5];
  p.x = s.ball.x + 0.18;
  p.z = s.ball.z;
  p.cooldown = 0;
  p.y = 0.9;
  p.jumpTime = 0.36;
  p.jumpLength = 0.72;
  p.jumpHeight = 0.95;
  p.actionTime = 0.36;
  p.action = 'block';
  frame(s);
  assert.equal(s.stats[1].blocks, 1);
  assert.equal(s.ball.mode, 'loose');
  for (const player of s.players.slice(0, 5)) {
    player.x = -12;
    player.z = -6;
  }
  p.x = s.ball.flight.to.x;
  p.z = s.ball.flight.to.z;
  until(s, () => s.ball.mode === 'held');
  assert.equal(s.stats[1].rebounds, 1);
  assert.equal(s.shotClock, 24);
  assert.equal(s.possession, 1);
});
test('offensive rebound after a missed rim shot restores 14 seconds', () => {
  const s = ready({ twoPlayer: true });
  setShot(s, -8);
  assert.equal(s.ball.flight.made, false);
  until(s, () => s.ball.mode === 'loose');
  const p = s.players[4];
  p.x = s.ball.flight.to.x;
  p.z = s.ball.flight.to.z;
  until(s, () => s.ball.mode === 'held');
  assert.equal(s.stats[0].rebounds, 1);
  assert.equal(s.shotClock, 14);
  assert.equal(s.possession, 0);
});
test('shot clock turnover, then a shot released before the game horn counts', () => {
  const s = ready();
  s.shotClock = 0.004;
  frame(s);
  assert.equal(s.phase, 'inbound');
  assert.equal(s.ball.owner, 5);
  assert.equal(s.stats[0].turnovers, 1);
  const late = ready();
  setShot(late, RIM_X - 4);
  late.clock = 0.001;
  late.shotClock = 0.001;
  frame(late);
  assert.equal(late.phase, 'live');
  assert.equal(late.clock, 0);
  until(late, () => late.phase === 'break');
  assert.equal(late.score[0], 2);
  assert.equal(late.stats[0].turnovers, 0);
});
test('draw at end of fourth or overtime opens another overtime, then final freezes', () => {
  const s = ready({ quarterSeconds: 5, overtimeSeconds: 3 });
  s.quarter = 4;
  s.clock = 0.001;
  frame(s);
  assert.equal(s.phase, 'break');
  until(s, () => s.phase === 'live');
  assert.equal(s.quarter, 5);
  assert.equal(s.clock, 3);
  s.clock = 0.001;
  frame(s);
  until(s, () => s.phase === 'live');
  assert.equal(s.quarter, 6);
  s.score[1] = 2;
  s.clock = 0.001;
  frame(s);
  assert.equal(s.phase, 'final');
  const end = JSON.stringify(s);
  stepMatch(s, 120, [{ shoot: true }]);
  assert.equal(JSON.stringify(s), end);
});
test('two autonomous teams finish full-length games, change ends, share the ball, shoot and rebound', () => {
  for (const seed of [1, 2, 3]) {
    const s = createMatch({ demo: true, seed });
    const periods = new Set();
    let i = 0;
    for (; s.phase !== 'final' && i < 65000; i++) {
      frame(s);
      periods.add(s.quarter);
      assert.deepEqual(s.attack, s.quarter <= 2 ? [1, -1] : [-1, 1]);
      if (i % 150 === 0) {
        assert.ok(s.clock >= 0 && s.shotClock >= 0);
        for (const p of s.players)
          assert.ok(Math.abs(p.x) <= 13.65 && Math.abs(p.z) <= 7.15 && p.stamina >= 0 && p.stamina <= 1);
      }
    }
    assert.equal(s.phase, 'final');
    assert.notEqual(s.score[0], s.score[1]);
    assert.ok(periods.has(1) && periods.has(2) && periods.has(3) && periods.has(4));
    for (const [id, stats] of s.stats.entries()) {
      assert.equal(s.score[id], 2 * stats.fgm + stats.threes);
      assert.ok(
        stats.fga >= stats.fgm &&
          stats.fgm > 5 &&
          stats.rebounds > 0 &&
          stats.assists > 0 &&
          stats.passes > 8 &&
          stats.steals > 0
      );
    }
  }
});

test('pause cancels a charged shot; holding across resume needs a fresh press', () => {
  const s = ready();
  frame(s, { shoot: true });
  assert.ok(shotMeter(s).active);
  cancelMatchInput(s);
  frame(s, { shoot: true, shootPressed: true });
  assert.equal(shotMeter(s).active, false);
  frame(s, { shoot: false, shootReleased: true });
  assert.equal(s.stats[0].fga, 0);
  frame(s, { shoot: true });
  assert.ok(shotMeter(s).active);
});

test('sprint gather flows into a dunk; a steal gives immediate steering and passing control to the defender', () => {
  const s = ready({ twoPlayer: true });
  isolate(s);
  const home = s.players[0];
  home.x = RIM_X - 2.65;
  home.z = 0.15;
  stepMatch(s, 0.66, [{ x: 1, sprint: true, shoot: true }, {}]);
  frame(s, { shoot: false }, {});
  assert.equal(s.ball.flight.dunk, true, 'releasing sprint together with shoot preserves the running gather');
  assert.equal(home.action, 'dunk');
  const next = ready({ twoPlayer: true });
  const defender = next.players[5],
    handler = next.players[0];
  defender.x = handler.x + 0.66;
  defender.z = handler.z;
  defender.cooldown = 0;
  next.rng = 0;
  frame(next, {}, { movePressed: true });
  assert.equal(next.ball.owner, 5);
  const z = defender.z;
  stepMatch(next, 0.24, [{}, { z: 1, sprint: true }]);
  assert.ok(defender.z > z + 0.5);
  frame(next, {}, { passPressed: true, z: 1 });
  assert.equal(next.ball.mode, 'pass');
  assert.equal(next.ball.flight.fromId, 5);
});
