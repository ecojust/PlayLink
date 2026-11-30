// node verify-checkpoint.mjs <downloaded Emberwake original/ directory>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

if (!process.argv[2]) throw new Error('Provide the original/ directory containing 4243102677/');
const source = pathToFileURL(resolve(process.argv[2], '4243102677/src/logic/sim.js'));
const { GameSim } = await import(source.href);
const adapter = readFileSync(new URL('../../../../game-library/web/emberwake/adapter.user.js', import.meta.url), 'utf8');
// Return the shipped functions from their private scope only inside this test.
const instrumented = adapter.replace(/\}\)\(\);\s*$/, 'return {installCheckpointTracking, saveGame, restoreCheckpointSim}; })();');
const api = runInNewContext(instrumented, {
  document: { readyState: 'loading', addEventListener() {} }, addEventListener() {},
  requestAnimationFrame() {}, innerWidth: 960, innerHeight: 540, structuredClone,
});

class View { buildNature() {} }
api.installCheckpointTracking(View);
const game = sim => ({
  sim, engine: { cameraRig: {} }, router: { bossNight: false }, view: { beams: new Map() },
  aim: { x: 0, z: 0 }, mark: { x: 0, z: 0 }, guardRingFor: 0,
});
function step(sim, count) {
  for (let i = 0; i < count; i++) {
    sim.step(1 / 30, { move: { x: 0, z: 0 }, aim: { x: 4, z: 1 }, autoAct: true });
    sim.drainEvents();
  }
}
function continueNight(sim) {
  sim.rng.ai.next();
  sim.rng.shop.weighted([{ weight: 1, value: 'x' }]);
  step(sim, 120);
  return api.saveGame(game(sim));
}
for (const seed of [11, 84]) {
  const sim = new GameSim({ seed, difficulty: 'normal', hero: 'emberguard' });
  const view = new View();
  view.sim = sim;
  view.buildNature(seed);
  step(sim, 80);
  sim.callNight();
  step(sim, 900);
  const saved = api.saveGame(game(sim));
  assert.ok(sim.world.monsters.size > 0);
  const expected = continueNight(sim);
  for (let attempt = 0; attempt < 2; attempt++) {
    const resumed = api.restoreCheckpointSim(GameSim, saved);
    for (const monster of resumed.mobs) assert.equal(monster, resumed.world.monsters.get(monster.id));
    for (const node of resumed.grid.node) if (node) assert.equal(node, resumed.world.nodes.get(node.id));
    assert.deepEqual(continueNight(resumed), expected);
  }
}
console.log('Both first-night simulations and repeated checkpoint restores match.');
