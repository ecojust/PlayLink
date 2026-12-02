// Geometry-only verification. Canvas calls are stubbed; this is not image/GPU QA.
// Usage: node tools/harbor-kitchen/qa/models.mjs [report.json]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../../', import.meta.url));
const modelPath = 'game-library/web/harbor-kitchen/models.js';
const vendorPath = 'game-library/web/harbor-kitchen/vendor/three.module.js';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8' }).trim();
const files = Object.fromEntries([modelPath, vendorPath].map(path => {
  const bytes = readFileSync(new URL(`../../../${path}`, import.meta.url));
  const committed = execFileSync('git', ['show', `${sourceCommit}:${path}`], { cwd: repository, maxBuffer: 4 * 1024 * 1024 });
  assert.equal(sha256(bytes), sha256(committed), `${path} must match the recorded source commit`);
  return [path, { bytes: bytes.length, sha256: sha256(bytes) }];
}));

const context = new Proxy({
  createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
  createLinearGradient: () => ({ addColorStop() {} }),
}, { get: (object, key) => key in object ? object[key] : () => {} });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => context }) };
const THREE = await import('../../../game-library/web/harbor-kitchen/vendor/three.module.js');
const api = await import('../../../game-library/web/harbor-kitchen/models.js');
const materials = api.createMaterials();
const roots = {
  vessel: api.createVessel(materials),
  chefBlue: api.createChef(0, materials),
  chefOrange: api.createChef(1, materials),
  trolley: api.createTrolley(materials),
};
for (const kind of ['tomato', 'mushroom', 'pumpkin', 'board', 'bowls', 'serve', 'pot', 'counter', 'trash', 'sink']) {
  roots[`station:${kind}`] = api.createStation(kind, materials);
}
for (const food of ['tomato', 'mushroom', 'pumpkin']) {
  for (const stage of ['raw', 'cut', 'soup']) roots[`food:${food}:${stage}`] = api.createFood({ food, stage }, materials);
}
roots.bowl = api.createFood({ stage: 'bowl' }, materials);

const objects = {};
for (const [name, root] of Object.entries(roots)) {
  let meshes = 0, triangles = 0, vertices = 0;
  root.updateMatrixWorld(true);
  root.traverse(node => {
    assert.ok(node.matrixWorld.elements.every(Number.isFinite), `${name}: finite transform`);
    if (!node.isMesh) return;
    meshes++;
    const { position, normal, uv } = node.geometry.attributes;
    assert.ok(position && normal, `${name}: positions and normals exist`);
    assert.equal(normal.count, position.count, `${name}: matching normal count`);
    for (const [attribute, values] of [['position', position], ['normal', normal], ['uv', uv]]) {
      if (values) assert.ok(values.array.every(Number.isFinite), `${name}: finite ${attribute}`);
    }
    if (node.geometry.index) {
      assert.ok(node.geometry.index.array.every(index => index >= 0 && index < position.count), `${name}: indices in range`);
    }
    vertices += position.count;
    triangles += (node.geometry.index?.count || position.count) / 3;
  });
  assert.ok(meshes > 0 && triangles > 0, `${name}: renderable geometry`);
  const bounds = new THREE.Box3().setFromObject(root);
  objects[name] = { meshes, triangles, vertices, bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() } };
}

let deck;
roots.vessel.traverse(node => { if (node.isMesh && node.material === materials.deck) deck = node; });
assert.ok(deck, 'deck surface exists');
const deckBounds = new THREE.Box3().setFromObject(deck);
assert.ok(deckBounds.min.x <= 0 && deckBounds.max.x >= 11 && deckBounds.min.z <= 0 && deckBounds.max.z >= 6, 'deck covers the 11 × 6 metre playable area');
assert.ok(Math.abs(deckBounds.max.y) < 1e-6, 'deck bevel top coincides with the y=0 walking plane');
for (const name of ['chefBlue', 'chefOrange']) {
  const chef = roots[name];
  for (const key of ['leftLeg', 'rightLeg', 'leftArm', 'rightArm', 'carryAnchor']) {
    const pivot = chef.userData[key];
    assert.ok(pivot?.isGroup && pivot.parent === chef, `${name}: preserved ${key} animation pivot`);
  }
  assert.ok(objects[name].bounds.max[1] > 1.6 && objects[name].bounds.max[1] < 1.8, `${name}: adult height`);
}
const pot = roots['station:pot'].userData;
assert.ok(pot.liquid?.isMesh && pot.liquid.visible === false, 'pot starts with hidden soup surface');
assert.ok(pot.burner?.isMesh && pot.burnerMaterial?.emissive, 'pot exposes burner light state');
assert.ok(pot.liquid.material !== api.createStation('pot', materials).userData.liquid.material, 'each pot owns its independently coloured soup material');
const bowls = roots['station:bowls'].userData.bowls;
assert.equal(bowls.children.length, 3, 'three bowls can be individually shown/hidden');
for (const child of bowls.children) assert.ok(child.isGroup && child.children.length, 'each bowl has independent renderable geometry');
for (const [name, root] of Object.entries(roots)) {
  if (name.startsWith('station:')) assert.ok(root.userData.itemAnchor?.parent === root, `${name}: item anchor remains attached`);
}

const report = {
  status: 'passed',
  generatedAt: new Date().toISOString(),
  sourceCommit,
  files,
  script: { path: 'tools/harbor-kitchen/qa/models.mjs', sha256: sha256(readFileSync(fileURLToPath(import.meta.url))) },
  checks: ['finite transforms/positions/normals/UVs', 'valid mesh indices', 'nonempty models', 'playable deck bounds and floor height', 'adult chef height and animation pivots', 'pot state nodes and independent soup materials', 'three individually visible bowls', 'attached station item anchors'],
  objects,
  deckBounds: { min: deckBounds.min.toArray(), max: deckBounds.max.toArray() },
  limitations: ['Canvas drawing is stubbed; textures, shaders, lighting and visual occlusion require browser/image QA.', 'Mesh counts are model structure counts, not measured GPU draw calls.'],
};
const output = `${JSON.stringify(report, null, 2)}\n`;
if (process.argv[2]) writeFileSync(process.argv[2], output);
else process.stdout.write(output);
