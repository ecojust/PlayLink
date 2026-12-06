// Actual Starfall New/Continue UI. Only the SDK 30000ms timeout is advanced.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../..');
const { chromium } = require(path.join(root, 'desktop/node_modules/playwright'));
const output = process.env.QA_OUTPUT || '/tmp/playlink-starfall-autosave';
(async () => {
  const server = http.createServer((req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
      if (!file.startsWith(root + path.sep)) throw new Error('path');
      res.setHeader('Content-Type', { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    } catch { res.statusCode = 404; res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  fs.mkdirSync(output, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
    window.__qaTimers = new Map(); window.__qaStatuses = []; let serial = 2e9;
    window.__qaPad = { id: 'QA standard controller', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes: [0,0,0,0], buttons: Array.from({length:17},()=>({pressed:false,touched:false,value:0})) };
    Object.defineProperty(navigator, 'getGamepads', {value:()=>[window.__qaPad]});
    window.setTimeout = (fn, ms, ...args) => { if (ms !== 30000) return set(fn, ms, ...args); const id = ++serial; window.__qaTimers.set(id, () => fn(...args)); return id; };
    window.clearTimeout = id => { if (!window.__qaTimers.delete(id)) clear(id); };
    addEventListener('playlink:save-status', event => window.__qaStatuses.push(event.detail));
  });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/game-library/web/starfall/tv.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__starfallReady && document.body.dataset.tvStage === 'menu', null, { timeout: 180000 });
    await page.keyboard.press('Enter');
    console.log('Starfall: started using focused native button + keyboard Enter');
    await page.waitForFunction(() => window.__starfall.world.tick > 0, null, { timeout: 60000, polling: 1000 });
    await page.evaluate(() => { const [id, tick] = [...window.__qaTimers][0]; window.__qaTimers.delete(id); tick(); });
    await page.waitForFunction(() => window.__qaStatuses.some(e => e.status === 'saved'), null, { timeout: 30000 });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('starfall.session.v1')));
    assert.ok(saved.world.tick > 0); assert.ok(saved.world.ships.items.length > 0);
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__starfallReady && document.body.dataset.tvStage === 'menu', null, { timeout: 180000 });
    assert.equal(await page.locator('#launch').textContent(), '继续上次战役');
    // Page suspension may commit a newer checkpoint than the timer sample above.
    const latest = await page.evaluate(() => JSON.parse(localStorage.getItem('starfall.session.v1')));
    assert.ok(latest.world.tick >= saved.world.tick);
    const hold = async button => { await page.evaluate(i => { const b=window.__qaPad.buttons[i]; b.pressed=true;b.value=1;window.__qaPad.timestamp++; },button); };
    const release = async button => { await page.evaluate(i => { const b=window.__qaPad.buttons[i]; b.pressed=false;b.value=0;window.__qaPad.timestamp++; },button); await page.waitForTimeout(300); };
    await hold(13);
    await page.waitForFunction(() => document.activeElement?.id === 'return', null, {timeout:30000,polling:500}); await release(13);
    await hold(12);
    await page.waitForFunction(() => document.activeElement?.id === 'launch', null, {timeout:30000,polling:500}); await release(12);
    await hold(0);
    await page.waitForFunction(() => document.body.dataset.tvStage === 'paused' && window.__qaStatuses.some(e => e.status === 'loaded'), null, { timeout: 30000 });
    await release(0);
    console.log('Starfall: physical directions + A loaded native Continue into pause');
    const restored = await page.evaluate(() => ({ state: window.JoystickGameQA.snapshot(), tick: window.__starfall.world.tick, time: window.__starfall.world.time, status: window.__qaStatuses.map(e => e.status) }));
    assert.equal(restored.tick, latest.world.tick); assert.equal(restored.time, latest.world.time);
    await page.screenshot({ path: path.join(output, 'continued-paused.png') });
    await page.locator('#launch').click({ force: true, noWaitAfter: true });
    await page.waitForFunction(tick => window.__starfall.world.tick > tick, latest.world.tick, { timeout: 60000 });
    assert.deepEqual(errors, []);
    const result = { passed: true, input: 'keyboard Enter starts; simulated standard gamepad Down/Up/A selects Continue; native pause/resume', timer: 'scheduled 30000ms callback advanced, not wall-clock 30 seconds', saved: { tick: saved.world.tick, time: saved.world.time, ships: saved.world.ships.count }, latest: {tick:latest.world.tick,time:latest.world.time}, restored, errors };
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result));
  } catch (error) {
    const state = await page.evaluate(() => ({stage:document.body.dataset.tvStage,snapshot:window.JoystickGameQA?.snapshot?.(),status:window.__qaStatuses})).catch(()=>null); fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ passed: false, error: error.stack, errors,state }, null, 2)); throw error;
  } finally { await page.close(); await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
