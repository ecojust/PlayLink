// Capture the three selectable cars and split-screen using ordinary menu/keyboard input.
// Observations use only the game's read-only snapshot; no model state is injected.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const scope = process.env.MINI4WD_VEHICLE_SCOPE || 'all';
assert.ok(['all', 'split'].includes(scope), 'MINI4WD_VEHICLE_SCOPE must be all or split');
const output = resolve(process.env.MINI4WD_QA_OUTPUT || resolve(root, 'reference/docs/guide/mini4wd-3d/1.1.0/reports'));
const base = (process.env.PLAYLINK_BASE_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const reportFile = resolve(output, 'vehicles-browser.json');
try {
  await access(reportFile);
  throw new Error('This output already contains vehicle evidence. Set MINI4WD_QA_OUTPUT to a new directory.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await mkdir(output, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const assetNames = ['tv.html', 'android-entry.html', 'game.js', 'renderer.js', 'vehicle-models.js', 'simulation.js', 'audio.js', 'style.css', 'game-config.json', 'vendor/three.module.js'];
const frozenAssets = {};
for (const name of assetNames) {
  const bytes = await readFile(resolve(root, 'game-library/web/mini4wd-3d', name));
  frozenAssets[name] = { bytes: bytes.length, sha256: hash(bytes) };
}
const startedAt = new Date().toISOString();
const report = {
  startedAt, passed: false, scope,
  skippedTests: scope === 'split' ? ['Normal menu selects and drives boomerang', 'Normal menu selects and drives flying-fox', 'Normal menu selects and drives battle-dragon'] : [],
  script: { path: 'tools/mini4wd-3d/vehicle-browser.mjs', sha256: hash(await readFile(fileURLToPath(import.meta.url))) },
  sourceAssets: frozenAssets,
  captures: [], tests: [], errors: [], httpErrors: [], loadedAssets: {},
  physicalTvTested: false, physicalPhoneTested: false, physicalControllerTested: false,
  inputMethod: 'Playwright ordinary select, click and keyboard events; read-only game snapshots',
  performanceScope: 'Linux headless Chromium software WebGL; observed frame intervals are not target device performance.',
  visualReview: 'Screenshots require a separate human visual review; this script does not rate appearance.',
};
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
report.browserVersion = browser.version();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
const page = await context.newPage();
page.setDefaultTimeout(60000);
const responseReads = [];
page.on('pageerror', error => report.errors.push(error.message));
page.on('response', response => {
  if (response.status() >= 400) report.httpErrors.push({ status: response.status(), url: response.url() });
  const pathname = new URL(response.url()).pathname;
  const suffix = pathname.split('/mini4wd-3d/')[1];
  if (!suffix || !assetNames.includes(suffix)) return;
  responseReads.push((async () => {
    try {
      const bytes = await response.body(), observed = { bytes: bytes.length, sha256: hash(bytes) };
      assert.deepEqual(observed, frozenAssets[suffix], `Loaded ${suffix} differs from the frozen local asset`);
      report.loadedAssets[suffix] = observed;
    } catch (error) { report.errors.push(error.message); }
  })());
});
const state = () => page.evaluate(() => window.__mini4wd);
const wait = (condition, argument) => page.waitForFunction(condition, argument, { timeout: 60000 });
const frames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
async function check(name, run) {
  const started = Date.now();
  try {
    const detail = await run();
    report.tests.push({ name, passed: true, durationMs: Date.now() - started, detail });
    console.log('PASS', name);
  } catch (error) {
    report.tests.push({ name, passed: false, durationMs: Date.now() - started, error: error.message });
    throw error;
  }
}
async function openMenu(models, players = 1) {
  await page.goto(`${base}/mini4wd-3d/tv.html?lang=en`);
  await wait(() => window.__mini4wd && !window.__mini4wd.renderError);
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
  assert.match(await page.locator('#menu-title').innerText(), /激斗四驱车/);
  // Versus supports normal respawning if software rendering stretches the capture run.
  await page.selectOption('#mode', 'versus');
  await page.selectOption('#players', String(players));
  await page.selectOption('#car-1', String(models[0]));
  if (players === 2) await page.selectOption('#car-2', String(models[1]));
  await page.click('#start-button');
  await wait(() => __mini4wd.screen === 'play');
  const snapshot = await state();
  assert.equal(snapshot.playerCount, players);
  assert.deepEqual(snapshot.world.cars.filter(car => !car.bot).map(car => car.model), models);
  return snapshot;
}
async function driveAndPark(index, distance = index ? 4 : 5) {
  // Player 2 spawns above a tree; its clear exit is east, as in browser.mjs.
  const axis = index ? 'x' : 'z';
  const steering = index ? 'ArrowRight' : 'KeyS';
  const gas = index ? 'Enter' : 'KeyJ';
  const brake = index ? 'ShiftRight' : 'KeyK';
  const before = (await state()).world.cars.find(car => car.id === `player-${index + 1}`);
  await page.keyboard.up(brake);
  await page.keyboard.down(steering); await page.keyboard.down(gas);
  await wait(({ id, axis, start, distance }) => {
    const car = __mini4wd.world.cars.find(item => item.id === id);
    return __mini4wd.screen === 'play' && car.hp > 0 && car[axis] > start + distance;
  }, { id: before.id, axis, start: before[axis], distance });
  await page.keyboard.up(gas); await page.keyboard.up(steering); await page.keyboard.down(brake);
  await wait(id => {
    const car = __mini4wd.world.cars.find(item => item.id === id);
    return car.hp > 0 && Math.hypot(car.vx, car.vz) < .3;
  }, before.id);
  const after = (await state()).world.cars.find(car => car.id === before.id);
  return { axis, distance, before, after };
}
async function capture(name, width, height, expectedModels) {
  await page.setViewportSize({ width, height });
  await frames();
  // Avoid a known damage-blink state. Subsequent combat can still occur before
  // the screenshot completes, so appearance needs a separate visual review.
  await wait(() => __mini4wd.screen === 'play' && __mini4wd.world.cars.filter(car => !car.bot).every(car => car.hp > 0 && car.hurt === 0));
  const snapshot = await state();
  assert.equal(snapshot.screen, 'play'); assert.equal(snapshot.renderError, '');
  assert.deepEqual(snapshot.world.cars.filter(car => !car.bot).map(car => car.model), expectedModels);
  const metrics = await page.evaluate(() => {
    const rect = element => {
      const r = element.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    return {
      viewport: { width: innerWidth, height: innerHeight },
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      canvases: Array.from(document.querySelectorAll('.viewport:not([hidden]) > canvas:not(.minimap)')).map(canvas => ({ ...rect(canvas), bufferWidth: canvas.width, bufferHeight: canvas.height })),
      hud: Array.from(document.querySelectorAll('#stage-title,#progress,#timer,.viewport:not([hidden]) .player-stats')).map(element => ({ text: element.textContent, ...rect(element) })),
    };
  });
  assert.equal(metrics.horizontalOverflow, false);
  assert.equal(metrics.canvases.length, expectedModels.length);
  for (const canvas of metrics.canvases) {
    assert.ok(canvas.width > 100 && canvas.height > 100 && canvas.bufferWidth > 0 && canvas.bufferHeight > 0);
    assert.ok(canvas.x >= 0 && canvas.y >= 0 && canvas.x + canvas.width <= width + 1 && canvas.y + canvas.height <= height + 1);
  }
  const filename = `${name}-${width}.png`;
  await page.screenshot({ path: resolve(output, filename) });
  report.captures.push({ file: filename, metrics, snapshot });
}
async function frameIntervals() {
  return page.evaluate(() => new Promise(done => {
    const times = [];
    function sample(now) {
      times.push(now);
      if (times.length < 9) { requestAnimationFrame(sample); return; }
      const intervals = times.slice(1).map((time, index) => time - times[index]);
      done({ samples: intervals.length, intervalsMs: intervals, meanIntervalMs: intervals.reduce((sum, value) => sum + value, 0) / intervals.length });
    }
    requestAnimationFrame(sample);
  }));
}

try {
  const singleCars = scope === 'all' ? [[0, 'boomerang'], [1, 'flying-fox'], [2, 'battle-dragon']] : [];
  for (const [model, name] of singleCars) {
    await check(`Normal menu selects and drives ${name}`, async () => {
      await openMenu([model]);
      const movement = await driveAndPark(0);
      assert.equal(movement.after.paint, '#42b9ef');
      // Rotate with the actual steering while braking, exposing the same side profile for comparison.
      await page.keyboard.down('KeyD');
      await wait(() => Math.abs(__mini4wd.world.cars[0].angle) < .08);
      await page.keyboard.up('KeyD');
      await capture(name, 1280, 720, [model]);
      await capture(name, 960, 540, [model]);
      await page.keyboard.up('KeyK');
      return movement;
    });
  }
  await check('Two different cars drive independently in split-screen', async () => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await openMenu([1, 2], 2);
    await page.keyboard.down('ShiftRight');
    const first = await driveAndPark(0), second = await driveAndPark(1);
    const snapshot = await state();
    assert.equal(snapshot.world.cars.find(car => car.id === 'player-1').paint, '#42b9ef');
    assert.equal(snapshot.world.cars.find(car => car.id === 'player-2').paint, '#f3c44d');
    await capture('vehicles-split', 1280, 720, [1, 2]);
    await capture('vehicles-split', 960, 540, [1, 2]);
    const softwareFrameObservation = await frameIntervals();
    await page.keyboard.up('KeyK'); await page.keyboard.up('ShiftRight');
    return { first, second, softwareFrameObservation };
  });
  await Promise.all(responseReads);
  assert.deepEqual(report.errors, []); assert.deepEqual(report.httpErrors, []);
  for (const name of assetNames) {
    const bytes = await readFile(resolve(root, 'game-library/web/mini4wd-3d', name));
    assert.deepEqual({ bytes: bytes.length, sha256: hash(bytes) }, frozenAssets[name], `${name} changed during evidence capture`);
  }
  report.passed = true;
} catch (error) {
  report.failure = error.message;
  try { await page.screenshot({ path: resolve(output, 'vehicles-failure.png') }); } catch { /* Preserve the failure report even if the browser is unavailable. */ }
  process.exitCode = 1;
  console.error(error);
} finally {
  await Promise.all(responseReads);
  report.finishedAt = new Date().toISOString();
  await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n');
  await context.close(); await browser.close();
}
