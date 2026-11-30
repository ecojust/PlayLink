import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../../../../game-library/web/opus-2k/vendor/three.module.min.js';
import { createCameraRig } from '../../../../game-library/web/opus-2k/court-camera.js';
import { createMatch, stepMatch, RIM_X } from '../../../../game-library/web/opus-2k/match.js';

const dt = 1 / 30;
const forward = {x: 0, z: -1}, right = {x: 1, z: 0};

test('single-player follow input and attacking basket turn together after halftime', () => {
  const match = createMatch({quarterSeconds: 60, seed: 12, demo: true});
  const camera = new PerspectiveCamera(48, 16 / 9, .1, 115);
  const rig = createCameraRig(camera);
  const samples = new Map();
  let previousPossession = match.possession, stable = 0;
  for (let i = 0; i < 30 * 220 && samples.size < 2; i++) {
    stepMatch(match, dt);
    rig.update(match, dt, 'auto');
    stable = match.possession === previousPossession ? stable + 1 : 0;
    previousPossession = match.possession;
    if (match.phase !== 'live' || match.possession !== 0 || stable < 36) continue;
    if (![1, 3].includes(match.quarter) || samples.has(match.quarter)) continue;
    const dir = match.attack[0], [world] = rig.worldInput([forward]);
    camera.updateMatrixWorld();
    const hoop = new Vector3(dir * RIM_X, 3.05, 0).project(camera);
    assert.ok(world.x * dir > .8, JSON.stringify({world, dir}));
    assert.ok(Math.abs(hoop.x) < 1 && Math.abs(hoop.y) < 1);
    assert.equal(rig.arrow(dir), '↑');
    samples.set(match.quarter, dir);
  }
  assert.deepEqual([...samples], [[1,1],[3,-1]]);
});

test('shared automatic camera frames both rims and keeps rightward input along the court', () => {
  const match = createMatch({twoPlayer: true, seed: 12});
  const camera = new PerspectiveCamera(38, 16 / 9, .1, 115);
  const rig = createCameraRig(camera);
  rig.update(match, dt, 'auto');
  camera.updateMatrixWorld();
  for (const dir of [-1,1]) {
    const hoop = new Vector3(dir * RIM_X, 3.05, 0).project(camera);
    assert.ok(Math.abs(hoop.x) < 1 && Math.abs(hoop.y) < 1);
  }
  for (const frame of rig.worldInput([right,right])) assert.ok(frame.x > .98);
});
