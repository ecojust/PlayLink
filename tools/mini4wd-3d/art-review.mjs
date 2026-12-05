// Standalone vehicle showroom. These images inspect artwork, NOT gameplay or controller behaviour.
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.PLAYLINK_BASE_URL || 'http://127.0.0.1:8765';
const output = resolve(process.env.MINI4WD_ART_OUTPUT || 'reference/docs/guide/mini4wd-3d/1.1.0/reports/art-review');
await mkdir(output, { recursive: true });
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const files = ['game-library/web/mini4wd-3d/vehicle-models.js', 'game-library/web/mini4wd-3d/renderer.js', 'game-library/web/mini4wd-3d/vendor/three.module.js', 'tools/mini4wd-3d/art-review.mjs'];
const sources = Object.fromEntries(await Promise.all(files.map(async file => [file, sha256(await readFile(file))])));
const report = {
  purpose: 'Isolated procedural vehicle art review; these images are NOT evidence of gameplay, controller input or device performance.',
  sourceReference: 'BridgeMind Turbo Kart Rush src/kart/KartModel.ts @ 6c0456c7642447eae29e0832e7e542fec07ec07d (MIT)',
  sources, viewport: { width: 1200, height: 650 }, errors: [], checks: [],
  physicalTvTested: false, physicalPhoneTested: false, physicalControllerTested: false,
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: report.viewport, locale: 'en-US' });
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  await page.route('**/favicon.ico', route => route.fulfill({ status: 204 }));
  await page.goto(`${base}/mini4wd-3d/LICENSE.txt`);
  await page.setContent('<html lang="zh-CN"><head><title>车辆美术检查（非实际游玩）</title></head><body style="margin:0"><canvas style="display:block;width:1200px;height:650px"></canvas></body></html>');
  report.model = await page.evaluate(async () => {
    const THREE = await import(new URL('./vendor/three.module.js', location.href).href);
    const { buildCombatKart } = await import(new URL('./vehicle-models.js', location.href).href);
    const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true });
    renderer.setSize(1200, 650); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#b9d1d7');
    scene.add(new THREE.HemisphereLight('#e5f5ff', '#718575', 2.5));
    const sun = new THREE.DirectionalLight('#fff0cd', 3.1); sun.position.set(-5, 9, 7);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
    const fill = new THREE.DirectionalLight('#c0e6ff', 0.65); fill.position.set(-15, 15, 20); scene.add(fill);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#93a8a8', roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.y = -0.01; scene.add(floor);
    const camera = new THREE.PerspectiveCamera(40, 1200 / 650, 0.1, 100);
    camera.position.set(6, 6, 10); camera.lookAt(0, 0.35, 0);
    renderer.render(scene, camera);
    const baseline = { ...renderer.info.memory };
    const cars = [];
    for (let model = 0; model < 3; model++) {
      const car = buildCombatKart({ id: `player-${model + 1}`, paint: ['#46bde3', '#5c9dce', '#eba44d'][model], model, bot: false, angle: 0 });
      car.position.z = (model - 1) * 3; scene.add(car); cars.push(car);
    }
    renderer.render(scene, camera);
    const counts = cars.map(car => {
      let triangles = 0, meshes = 0;
      car.traverse(object => { if (object.isMesh) { triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3; meshes++; } });
      return { triangles, meshes, dimensionsXYZ: new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3()).toArray() };
    });
    // This state belongs only to the isolated art scene; no game module or simulation is loaded.
    window.artReview = { renderer, scene, camera, cars, baseline };
    return { counts, baseline, allocated: { ...renderer.info.memory }, drawCalls: renderer.info.render.calls };
  });
  for (const model of report.model.counts) {
    assert.ok(model.triangles < 10000); assert.ok(model.meshes <= 30);
    assert.ok(model.dimensionsXYZ[0] < 2.6 && model.dimensionsXYZ[2] < 1.9);
  }
  report.checks.push('Three silhouettes remain within combat footprint and per-car geometry budget.');
  await page.screenshot({ path: resolve(output, 'three-models.png') });
  await page.evaluate(() => {
    const { renderer, scene, camera, cars } = artReview;
    cars[1].visible = false; cars[2].visible = false; cars[0].position.z = 0;
    camera.position.set(3.3, 2.3, 3.7); camera.lookAt(0, 0.65, 0); renderer.render(scene, camera);
  });
  await page.screenshot({ path: resolve(output, 'front-detail.png') });
  await page.evaluate(() => {
    const { renderer, scene, camera } = artReview;
    camera.position.set(-3.3, 2, 3.5); camera.lookAt(0, 0.6, 0); renderer.render(scene, camera);
  });
  await page.screenshot({ path: resolve(output, 'rear-detail.png') });
  report.disposed = await page.evaluate(() => {
    const { renderer, scene, camera, cars } = artReview;
    for (const car of cars) { car.userData.disposeVehicle(); car.userData.disposeVehicle(); scene.remove(car); }
    renderer.render(scene, camera); return { ...renderer.info.memory };
  });
  assert.deepEqual(report.disposed, report.model.baseline);
  assert.deepEqual(report.errors, []);
  report.checks.push('Disposing all three models twice returns geometry and texture counts to the scene baseline.');
  report.passed = true;
} catch (error) {
  report.passed = false; report.failure = String(error); throw error;
} finally {
  await writeFile(resolve(output, 'art-review.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
console.log(`PASS isolated vehicle art review: ${output}`);
