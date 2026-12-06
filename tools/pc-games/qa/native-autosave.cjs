// Real game UI + native Continue, using the SDK's scheduled 30-second callback.
// This advances only the save timer; it never changes game state or simulates a win.
// Run: node tools/pc-games/qa/native-autosave.cjs [game-id ...]
// Requires desktop npm dependencies and Chromium. Optional: CHROMIUM_PATH, QA_OUTPUT, QA_SCREENSHOTS=1.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const { chromium } = require(path.join(root, 'desktop/node_modules/playwright'));
const supported = ['alchemists-lattice', 'solder-and-rain', 'oathstones', 'neon-arcana', 'atlas-of-ink', 'starbase-spooky', 'sugarplum-drop', 'starsling'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : supported;
if (ids.some(id => !supported.includes(id))) throw new Error(`Supported games: ${supported.join(', ')}`);
const output = process.env.QA_OUTPUT || '/tmp/playlink-native-autosave-browser';
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
(async () => {
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
    try {
      if (!file.startsWith(root + path.sep)) throw new Error('Invalid path');
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    } catch { res.statusCode = 404; res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const results = [];
  fs.mkdirSync(output, { recursive: true });
  try {
    for (const id of ids) {
      const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('dialog', dialog => dialog.accept());
      await page.route('**/playlink-gamepad.js', route => route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(root, 'playlink-joystick/playlink-gamepad.js'), 'utf8') }));
      await page.addInitScript(() => {
        window.__qaSaves = [];
        window.__qaTimers = new Map();
        let nextId = 2e9;
        const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
        window.setTimeout = (fn, ms, ...args) => {
          if (ms !== 30000) return set(fn, ms, ...args);
          const id = ++nextId;
          window.__qaTimers.set(id, () => fn(...args));
          return id;
        };
        window.clearTimeout = id => { if (!window.__qaTimers.delete(id)) clear(id); };
        addEventListener('playlink:save-status', event => window.__qaSaves.push(event.detail));
      });
      try {
        await page.goto(`http://127.0.0.1:${server.address().port}/game-library/web/${id}/tv.html?lang=en`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction(() => window.__qaTimers.size > 0, null, { timeout: 30000 });
        const action = id === 'neon-arcana' ? 'quest' : 'new';
        await page.locator(`#title-menu [data-act="${action}"]`).click({ force: true, noWaitAfter: true, timeout: 30000 });
        await page.waitForTimeout(300);
        await page.evaluate(() => {
          const [id, tick] = [...window.__qaTimers][0];
          window.__qaTimers.delete(id); tick();
        });
        await page.waitForFunction(() => window.__qaSaves.some(event => event.status === 'saved'), null, { timeout: 30000 });
        const first = await page.evaluate(() => ({ events: window.__qaSaves, state: window.JoystickGameQA?.snapshot?.(), saveKeys: Object.keys(localStorage) }));
        if (process.env.QA_SCREENSHOTS === '1') await page.screenshot({ path: path.join(output, `${id}-saved.png`) });
        await page.reload({ waitUntil: 'load' });
        await page.locator('#btn-continue').click({ force: true, noWaitAfter: true, timeout: 30000 });
        await page.waitForTimeout(250);
        const after = await page.evaluate(() => window.JoystickGameQA?.snapshot?.());
        if (errors.length) throw new Error(errors.join('; '));
        results.push({ id, passed: true, timer: 'scheduled 30000ms callback advanced; no wall-clock wait', errors, before: first.state, after, saveStatuses: first.events.map(event => event.status), saveKeys: first.saveKeys });
      } catch (error) {
        results.push({ id, passed: false, error: error.message, errors });
      } finally { await page.close(); }
      console.log(JSON.stringify(results.at(-1)));
      fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
    }
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
  if (results.some(result => !result.passed)) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
