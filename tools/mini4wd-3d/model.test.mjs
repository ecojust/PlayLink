import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, BattleSimulation, makeMap, moveCar, idleInput, syncDrivers, normalizeInput, terrain, WIDTH, HEIGHT } from '../../game-library/web/mini4wd-3d/simulation.js'
const players = [{ id: 'one', name: '一号' }, { id: 'two', name: '二号' }]
const parked = { ...idleInput(), brake: true }
function arena() {
  const sim = new BattleSimulation(createWorld(players, 1, 'versus'))
  sim.world.pickups = []
  sim.world.cars.forEach(c => { c.star = 0; sim.inputs.set(c.id, parked) })
  return sim
}

await test('side impact damages victim and repeated contact is not counted every frame', () => {
  const sim = arena(), [a, b] = sim.world.cars
  Object.assign(a, { x: 30, z: 25, angle: 0, vx: 15, vz: 0 })
  Object.assign(b, { x: 31.5, z: 25, angle: Math.PI / 2, vx: 0, vz: 0 })
  sim.step(1 / 60)
  assert.ok(b.hp < 100); assert.equal(a.hp, 100)
  const hp = b.hp
  Object.assign(a, { x: 30, z: 25 }); Object.assign(b, { x: 31.5, z: 25 })
  sim.step(1 / 60); assert.equal(b.hp, hp)
})
await test('front wall collision is protected; sideways wall collision costs life', () => {
  const sim = arena(), car = sim.world.cars[0]
  Object.assign(car, { x: 3, z: 12, angle: Math.PI, vx: -18, vz: 0 })
  moveCar(car, idleInput(), 0.04, sim.map, sim.world, sim.damage)
  assert.equal(car.hp, 100)
  Object.assign(car, { x: 3, z: 12, angle: Math.PI / 2, vx: -18, vz: 0 })
  moveCar(car, idleInput(), 0.04, sim.map, sim.world, sim.damage)
  assert.ok(car.hp < 100)
})
await test('suspension removes grass slowdown and oil causes spin', () => {
  const w = createWorld(players), map = makeMap(1), a = w.cars[0], b = structuredClone(a)
  Object.assign(a, { x: 20, z: 17, angle: 0, vx: 0, vz: 0 }); Object.assign(b, a, { suspension: true })
  assert.equal(terrain(map, w, a.x, a.z), 'grass')
  const gas = { ...idleInput(), gas: true }
  moveCar(a, gas, 0.1, map, w); moveCar(b, gas, 0.1, map, w)
  assert.ok(b.vx > a.vx * 2)
  Object.assign(a, { x: 35, z: 49, spin: 0 }); moveCar(a, gas, 0.1, map, w); assert.ok(a.spin > 0)
})
await test('fuel is collected only once and restores life', () => {
  const sim = arena(), car = sim.world.cars[0]
  car.hp = 10; sim.world.pickups = [{ id: 'fuel', kind: 'fuel', x: car.x, z: car.z }]
  sim.step(1 / 60); assert.equal(car.hp, 100); assert.equal(sim.world.pickups.length, 0)
  const score = car.score; sim.step(1 / 60); assert.equal(car.score, score)
})
await test('co-op clear and final clear advance; continue restores current stage', () => {
  const sim = new BattleSimulation(createWorld(players))
  sim.world.kills = sim.world.goal; sim.step(1 / 60); assert.equal(sim.world.phase, 'clear')
  sim.reset(players, 8); sim.world.kills = sim.world.goal; sim.step(1 / 60); assert.equal(sim.world.phase, 'complete')
  sim.reset(players, 5); sim.world.cars.forEach(c => c.hp = 0); sim.step(1 / 60); assert.equal(sim.world.phase, 'over')
  sim.reset(players); assert.equal(sim.world.stage, 5); assert.equal(sim.world.cars[0].hp, 100)
})
await test('later joins preserve ongoing combat and replicas preserve world state', () => {
  const sim = arena(); sim.world.cars[0].hp = 48; sim.world.kills = 3
  syncDrivers(sim.world, [...players, { id: 'three', name: '三号' }]); assert.equal(sim.world.cars.length, 3); assert.equal(sim.world.cars[0].hp, 48)
  const replica = new BattleSimulation(structuredClone(sim.world))
  syncDrivers(replica.world, players.slice(1)); assert.equal(replica.world.kills, 3); assert.equal(replica.world.cars[0].id, 'two')
})
await test('invalid input rejected and finite axes are bounded', () => {
  assert.equal(normalizeInput({ x: NaN, z: 0 }), null)
  assert.equal(normalizeInput({ x: '1', z: 0 }), null)
  assert.deepEqual(normalizeInput({ x: 500, z: -500, gas: 'true', brake: true }), { x: 1, z: -1, gas: false, brake: true })
})


await test('terminal state is frozen, including timers and inputs', () => {
  const sim = arena(); sim.world.phase = 'complete';
  const before = JSON.stringify(sim.world);
  sim.inputs.set('one', {x: 1, z: 0, gas: true, brake: false});
  for (let n = 0; n < 120; n++) sim.step(1 / 60);
  assert.equal(JSON.stringify(sim.world), before);
});
await test('versus ends at ten eliminations and names the winner', () => {
  const sim = arena(), [a, b] = sim.world.cars;
  a.kills = 9; b.hp = 1; sim.damage(b, 10, a.id);
  assert.equal(a.kills, 10); assert.equal(sim.world.phase, 'clear');
  assert.equal(sim.world.winner, a.name);
});
await test('powerups have distinct effects and flags cannot exceed stage goal', () => {
  for (const kind of ['turbo', 'suspension', 'star', 'flag', 'crown']) {
    const sim = new BattleSimulation(createWorld(players)), car = sim.world.cars[0];
    sim.inputs.set(car.id, parked); car.star = 0;
    sim.world.kills = sim.world.goal - 1;
    sim.world.pickups = [{id: 'test-item', kind, x: car.x, z: car.z}];
    sim.step(1 / 60);
    assert.equal(sim.world.pickups.length, 0);
    if (kind === 'turbo') assert.equal(car.turbo, 20);
    if (kind === 'suspension') assert.equal(car.suspension, true);
    if (kind === 'star') assert.equal(car.star, 8);
    if (kind === 'flag' || kind === 'crown') {
      assert.equal(sim.world.kills, sim.world.goal); assert.equal(sim.world.phase, 'clear');
    }
  }
});
await test('all eight arenas enclose cars with walls and start on passable terrain', () => {
  for (let stage = 1; stage <= 8; stage++) {
    const world = createWorld(players, stage), map = makeMap(stage);
    for (const car of world.cars) assert.equal(terrain(map, world, car.x, car.z), 'road');
    for (const [x,z] of [[-1,10],[10,-1],[WIDTH,10],[10,HEIGHT],[1,10]])
      assert.equal(terrain(map, world, x, z), 'wall');
  }
});
await test('same input stream produces identical results', () => {
  const a = arena(), b = arena();
  for (let n = 0; n < 600; n++) {
    const input = {x: n < 180 ? 1 : 0, z: n >= 180 ? 1 : 0, gas: n < 400, brake: n >= 400};
    for (const sim of [a,b]) { sim.inputs.set('one', input); sim.step(1/60); }
  }
  assert.deepEqual(a.world,b.world);
});
