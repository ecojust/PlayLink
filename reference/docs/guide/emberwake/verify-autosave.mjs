// node verify-autosave.mjs <verified original/ directory> [output directory]
// Uses normal UI/keyboard gameplay; observes the original Game without changing its state.
// Playwright's clock advances the 30-second schedule; this is not a performance benchmark.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../../desktop/node_modules/playwright/index.mjs';

if (!process.argv[2]) throw new Error('Provide verified original/ directory containing 4243102677/');
const original = resolve(process.argv[2]);
const repo = resolve(fileURLToPath(new URL('../../../..', import.meta.url)));
const output = resolve(process.argv[3] || '/tmp/playlink-emberwake-autosave');
await mkdir(output, {recursive:true});
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png'};
const shared = {'playlink-gamepad.js':'playlink-joystick/playlink-gamepad.js',
  'web-host.js':'tools/pc-games/web-host.js', 'web-host.css':'tools/pc-games/web-host.css', 'pc-bridge.js':'tools/pc-games/pc-bridge.js'};
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const prefix = '/game-library/web/emberwake/original/';
    const name = pathname.split('/').at(-1);
    const file = pathname.startsWith(prefix) ? resolve(original, pathname.slice(prefix.length))
      : pathname === `/game-library/web/${name}` && shared[name] ? resolve(repo, shared[name]) : resolve(repo, '.' + pathname);
    if (!file.startsWith(repo + sep) && !file.startsWith(original + sep)) throw new Error('Invalid path');
    const body = await readFile(file);
    response.writeHead(200, {'Content-Type':mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    response.end(body);
  } catch { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/game-library/web/emberwake/tv.html`;
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:.5,locale:'zh-CN'});
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(120000);
await page.addInitScript(() => {
  window.testSaveEvents = [];
  addEventListener('playlink:save-status', event => testSaveEvents.push({...event.detail, at:performance.now()}));
});
const observe = async () => page.evaluate(async () => {
  const {Game} = await import('./original/4243102677/src/game/game.js');
  const uiState = Game.prototype.uiState;
  Game.prototype.uiState = function (...args) { window.testGame = this; return uiState.apply(this, args); };
});
const record = () => page.evaluate(async () => {
  const db = await new Promise((resolve,reject) => {
    const request = indexedDB.open('puretv.emberwake.checkpoint.v1', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const saved = await new Promise((resolve,reject) => {
      const request = db.transaction('slots').objectStore('slots').get('latest');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!saved) return null;
    const {data} = saved, player = data.state.world.player;
    const node = data.grid.node.find(Boolean);
    return {x:player.x,z:player.z,hp:player.hp,hero:data.hero,difficulty:data.difficulty,seed:data.seed,
      nodesAreMap:data.state.world.nodes instanceof Map,
      gridAlias:!node || node === data.state.world.nodes.get(node.id)};
  } finally { db.close(); }
});
const statusCount = status => page.evaluate(status => testSaveEvents.filter(event => event.status === status).length, status);
const waitStatus = (status, count) => page.waitForFunction(({status,count}) =>
  testSaveEvents.filter(event => event.status === status).length >= count, {status,count});
try {
  await page.clock.install({time:new Date('2026-12-06T00:00:00Z')});
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.querySelector('#ui')?.dataset.screen === 'title');
  await observe();
  console.log('Loaded original title and checkpoint hooks.');
  console.log('Pausing scheduler clock.');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60000));
  console.log('Scheduler clock paused.');
  await page.clock.fastForward(60000);
  assert.equal(await record(), null);
  assert.equal(await statusCount('saving'), 0);
  checks.push('title/initialization never overwrites an existing slot or reports a save');
  console.log('Title remains unsaved after 60 seconds.');
  await page.locator('.ew-title__menu .ew-btn--primary').click({force:true});
  await page.locator('.ew-title__heroes .ew-btn--primary').click({force:true});
  await page.clock.runFor(17);
  await page.waitForFunction(() => !!window.testGame);
  console.log('Started original game.');
  await page.keyboard.press('Escape');
  await page.clock.runFor(17);
  await page.locator('.ew-pause__settings [role=radio]').first().click({force:true});
  await page.locator('.ew-screen--pause .ew-btn--primary').click({force:true});
  const start = await page.evaluate(() => [testGame.sim.world.player.x,testGame.sim.world.player.z]);
  await page.keyboard.down('s');
  await page.clock.runFor(160);
  await page.keyboard.up('s');
  const moved = await page.evaluate(() => [testGame.sim.world.player.x,testGame.sim.world.player.z]);
  assert.ok(Math.hypot(moved[0]-start[0],moved[1]-start[1])>.25, 'normal gameplay moves player');
  await page.keyboard.press('Escape');
  await page.clock.runFor(17);
  await page.waitForFunction(() => testGame.paused);
  await page.clock.fastForward(29000);
  assert.equal(await record(), null, 'no write before the first 30-second interval');
  await page.clock.fastForward(1000);
  await waitStatus('saved', 1);
  const saved = await record();
  assert.ok(saved.nodesAreMap && saved.gridAlias, 'IndexedDB keeps entity graph aliases and Maps');
  assert.ok(Math.hypot(saved.x-moved[0],saved.z-moved[1])<.05);
  checks.push('first 30-second tick commits real moved position and structured world graph');
  console.log('First autosave committed.');
  const firstEvents = await page.evaluate(() => testSaveEvents.map(e => ({status:e.status,reason:e.reason,at:e.at})));
  assert.deepEqual(firstEvents.map(e => e.status), ['saving','saved']);
  assert.equal(firstEvents[0].reason, 'timer');
  await page.screenshot({path:resolve(output,'saved.png')});
  await page.clock.fastForward(30000);
  await waitStatus('saved', 2);
  const events = await page.evaluate(() => testSaveEvents.filter(e => e.status === 'saving').map(e=>e.at));
  assert.equal(events[1]-events[0], 30000);
  checks.push('subsequent autosave runs after exactly 30 seconds');
  // Exercise actual IndexedDB failure without editing the simulation or stored slot.
  await page.evaluate(() => {
    window.testTransaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      if (this.name === 'puretv.emberwake.checkpoint.v1' && args[1] === 'readwrite') throw new DOMException('Test storage full','QuotaExceededError');
      return testTransaction.apply(this,args);
    };
  });
  await page.clock.fastForward(30000);
  await waitStatus('error', 1);
  assert.equal(await statusCount('saved'), 2);
  assert.deepEqual(await record(), saved);
  await page.evaluate(() => {IDBDatabase.prototype.transaction = testTransaction;});
  checks.push('failed IndexedDB write reports error and leaves the committed save intact');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.querySelector('#ui')?.dataset.screen === 'title');
  await observe();
  await page.locator('#emberwake-resume-checkpoint').click({force:true});
  await page.clock.runFor(17);
  await page.waitForFunction(() => !!window.testGame);
  const restored = await page.evaluate(() => ({x:testGame.sim.world.player.x,z:testGame.sim.world.player.z,
    hp:testGame.sim.world.player.hp,hero:testGame.sim.progress.hero,difficulty:testGame.sim.difficulty,
    nodesAreMap:testGame.sim.world.nodes instanceof Map,
    gridAlias:testGame.sim.grid.node.filter(Boolean).every(node => node === testGame.sim.world.nodes.get(node.id))}));
  assert.ok(Math.hypot(restored.x-saved.x,restored.z-saved.z)<.05);
  assert.equal(restored.hp,saved.hp); assert.equal(restored.hero,saved.hero); assert.equal(restored.difficulty,saved.difficulty);
  assert.ok(restored.nodesAreMap && restored.gridAlias);
  checks.push('reloading and choosing Continue restores the real saved run and entity identities');
  await page.keyboard.press('Escape'); await page.clock.runFor(17);
  await page.locator('#emberwake-save-checkpoint').click({force:true});
  await page.locator('#emberwake-checkpoint-dialog button').first().click({force:true});
  await waitStatus('saved', 1);
  assert.equal((await page.evaluate(() => testSaveEvents.find(e=>e.status==='saved'))).reason,'manual');
  checks.push('existing pause-menu confirmation still commits a manual checkpoint');
  assert.deepEqual(errors, []);
  await writeFile(resolve(output,'report.json'),JSON.stringify({checks,errors,clock:'accelerated 30-second scheduler; real original gameplay and IndexedDB',physicalDeviceTested:false},null,2)+'\n');
  console.log(JSON.stringify({checks,errors},null,2));
} catch (error) {
  console.error('Browser failure', await page.evaluate(() => ({screen:document.querySelector('#ui')?.dataset.screen,events:window.testSaveEvents,body:document.body.innerText.slice(0,1500)})).catch(()=>null), errors);
  await page.screenshot({path:resolve(output,'failure.png')}).catch(()=>{});
  throw error;
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
