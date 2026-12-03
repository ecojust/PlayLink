// Actual keyboard cooking regression. Run against a local server: node tests/browser.cjs [baseURL]
// Diagnostics are read-only; this test never writes model state or bypasses gameplay.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const base = process.argv[2] || 'http://127.0.0.1:5173';
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'qa/0.2.0');
const attempt = new Date().toISOString().replace(/[:.]/g, '-');
const attemptDir = path.join(output, 'attempts', attempt);
fs.mkdirSync(attemptDir, { recursive: true });
fs.copyFileSync(__filename, path.join(attemptDir, 'browser.cjs'));
const sourceFiles = ['game.js', 'model.js', 'art.js', 'tv.html', 'style.css', 'tests/browser.cjs'];
const frozenHashes = Object.fromEntries(sourceFiles.map(f => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')]));
const report = { startedAt: new Date().toISOString(), base, checks: [], errors: [], layouts: [], checkpoints: [], physicalTvTested: false, physicalPhoneTested: false };
const keys = [{ x: ['KeyA', 'KeyD'], y: ['KeyW', 'KeyS'], interact: 'KeyE', work: 'KeyF' }, { x: ['ArrowLeft', 'ArrowRight'], y: ['ArrowUp', 'ArrowDown'], interact: 'Space', work: 'ShiftRight' }];
const plateItem = value => value === 'plate' || value === 'dirty-plate' || value?.startsWith('dish-');
const plateTotal = s => s.cleanPlates + s.dirtyPlates + s.plateReturns.length + s.players.filter(p => plateItem(p.held)).length + s.stations.filter(p => plateItem(p.item)).length;
const staticSimulation = s => ({ timeLeft: s.timeLeft, orders: s.orders, stations: s.stations, players: s.players, cleanPlates: s.cleanPlates, dirtyPlates: s.dirtyPlates, plateReturns: s.plateReturns, score: s.score });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  const requests = [];
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) report.errors.push(`${r.status()} ${r.url()}`); });
  page.on('request', r => requests.push(r.url()));
  const snap = () => page.evaluate(() => window.kitchenDebug.snapshot());
  const station = (s, id) => s.stations.find(v => v.id === id);
  async function screenshot(name) { await page.screenshot({ path: path.join(attemptDir, name), fullPage: true }); }
  async function checkpoint(name) {
    const state = await snap();
    assert.equal(plateTotal(state), 2, `plate conservation at ${name}`);
    report.checkpoints.push({ name, state });
    return state;
  }
  async function axis(index, dimension, target) {
    const value = (await snap()).players[index][dimension];
    if (Math.abs(value - target) < 1.5) return;
    const direction = Math.sign(target - value), key = keys[index][dimension][direction > 0 ? 1 : 0];
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(({ index, dimension, target, direction }) => {
        const s = window.kitchenDebug.snapshot();
        if (s.status !== 'playing' || s.paused) return false;
        return direction * (s.players[index][dimension] - target) >= 0;
      }, { index, dimension, target, direction }, { timeout: 7000 });
    } finally { await page.keyboard.up(key); }
  }
  async function visit(index, id) {
    let s = await snap();
    // Reach the horizontal aisle without crossing either central worktop island.
    if (s.players[index].y > 300) await axis(index, 'x', s.players[index].x < 500 ? 200 : 780);
    await axis(index, 'y', 250);
    s = await snap(); const target = station(s, id);
    await axis(index, 'x', target.x);
    await axis(index, 'y', target.y < 250 ? 230 : 282);
    assert.equal((await snap()).targets[index], id, `player ${index + 1} faces ${id}`);
  }
  async function interact(index) { await page.keyboard.press(keys[index].interact); }
  async function workUntil(index, id, expected) {
    await page.keyboard.down(keys[index].work);
    try { await page.waitForFunction(({ id, expected }) => window.kitchenDebug.snapshot().stations.find(s => s.id === id).item === expected, { id, expected }, { timeout: 6500 }); }
    finally { await page.keyboard.up(keys[index].work); }
  }
  async function pauseAndCheck(label) {
    await page.keyboard.press('Escape');
    const before = await snap(); assert.equal(before.paused, true);
    await page.waitForTimeout(350);
    assert.deepEqual(staticSimulation(await snap()), staticSimulation(before), label);
    await page.keyboard.press('Escape'); assert.equal((await snap()).paused, false);
    report.checks.push(label);
  }
  async function addTomato(first = false) {
    await visit(0, 'tomatoes'); await interact(0); assert.equal((await snap()).players[0].held, 'tomato');
    await visit(0, 'board-a'); await interact(0); assert.equal(station(await snap(), 'board-a').item, 'tomato');
    if (first) {
      await page.keyboard.down('KeyF');
      await page.waitForFunction(() => window.kitchenDebug.snapshot().stations.find(s => s.id === 'board-a').progress > .35);
      await page.keyboard.up('KeyF');
      const progress = station(await snap(), 'board-a').progress;
      await page.waitForTimeout(250); assert.equal(station(await snap(), 'board-a').progress, progress);
      report.checks.push('Releasing work key pauses chopping progress');
      await pauseAndCheck('Esc freezes round, orders and chopping progress');
    }
    await workUntil(0, 'board-a', 'chopped-tomato'); await interact(0);
    assert.equal((await snap()).players[0].held, 'chopped-tomato');
    await visit(0, 'stove-a'); await interact(0); assert.equal((await snap()).players[0].held, null);
  }
  async function makeAndServeTomato(first = false) {
    await addTomato(first); assert.equal(station(await snap(), 'stove-a').pot.count, 1);
    await addTomato(); assert.equal(station(await snap(), 'stove-a').pot.count, 2);
    if (first) await pauseAndCheck('Esc freezes automatic cooking as well as order and round timers');
    await visit(0, 'plates'); await interact(0); assert.equal((await snap()).players[0].held, 'plate');
    await visit(0, 'stove-a');
    await page.waitForFunction(() => window.kitchenDebug.snapshot().stations.find(s => s.id === 'stove-a').pot.ready, null, { timeout: 8000 });
    await interact(0); assert.equal((await snap()).players[0].held, 'dish-tomato');
    assert.equal(station(await snap(), 'stove-a').pot.count, 0);
    if (first) await screenshot('plated-soup-1280.png');
    const old = await snap();
    await visit(0, 'serve'); await interact(0);
    const served = await checkpoint(first ? 'first-serving' : 'second-serving');
    assert.equal(served.served, old.served + 1); assert(served.score >= old.score + 100);
    assert.equal(served.players[0].held, null); assert.equal(served.orders.length, 3);
    assert(served.plateReturns.length >= 1); assert(served.timeLeft < 180);
  }
  try {
    await page.goto(base + '/tv.html?lang=en');
    await page.waitForFunction(() => window.kitchenDebug);
    assert.equal(await page.title(), '小小忙厨 · 双人厨房');
    let s = await snap(); assert.equal(s.status, 'ready'); assert.equal(s.timeLeft, 180); assert.equal(s.cleanPlates, 2);
    await page.waitForTimeout(180); assert.equal((await snap()).timeLeft, 180);
    await screenshot('ready-1280.png'); await page.locator('#round-button').click();
    assert.equal((await snap()).status, 'playing'); report.checks.push('Ready screen waits for explicit start; English system and lang=en retain Chinese');
    await makeAndServeTomato(true); report.checks.push('Actual P1 keyboard completes raw ingredient → chopping → two-portion pot → boiling → clean plate → matching delivery');
    await makeAndServeTomato();
    await visit(0, 'plates'); await interact(0); s = await checkpoint('clean-plates-exhausted');
    assert.equal(s.cleanPlates, 0); assert.equal(s.players[0].held, null); assert.equal(s.served, 2);
    report.checks.push('Two successful deliveries exhaust both clean plates; empty shelf refuses pickup');
    await screenshot('empty-plates-1280.png');
    await page.waitForFunction(() => window.kitchenDebug.snapshot().dirtyPlates === 2, null, { timeout: 6000 });
    await visit(0, 'returns'); await interact(0); assert.equal((await snap()).players[0].held, 'dirty-plate');
    await visit(0, 'sink'); await interact(0); assert.equal(station(await snap(), 'sink').item, 'dirty-plate');
    await workUntil(0, 'sink', 'plate'); await interact(0); assert.equal((await snap()).players[0].held, 'plate');
    await visit(0, 'plates'); await interact(0); s = await checkpoint('washed-and-returned');
    assert.equal(s.cleanPlates, 1); assert.equal(s.dirtyPlates, 1); assert.equal(s.players[0].held, null);
    report.checks.push('Returned dirty plate is collected, washed by held work key, retrieved and returned to clean shelf');
    // Give the second chef an independent ingredient and confirm the right Shift work binding.
    await visit(1, 'onions'); await interact(1); assert.equal((await snap()).players[1].held, 'onion');
    await visit(1, 'board-b'); await interact(1); await workUntil(1, 'board-b', 'chopped-onion');
    await interact(1); assert.equal((await snap()).players[1].held, 'chopped-onion');
    await checkpoint('second-chef-chopped-onion'); report.checks.push('P2 arrows, Space and held right Shift independently pick up, place, chop and retrieve onion');
    await screenshot('gameplay-1280.png');
    await page.keyboard.down('KeyD'); await page.waitForTimeout(100);
    await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await page.keyboard.up('KeyD');
    assert.equal((await snap()).paused, true); s = await snap(); await page.waitForTimeout(200);
    assert.deepEqual(staticSimulation(await snap()), staticSimulation(s));
    await page.locator('#resume').click(); s = await snap(); await page.waitForTimeout(200);
    assert.deepEqual((await snap()).players, s.players); report.checks.push('Synthetic window blur freezes simulation and clears held input; explicit resume has no stuck movement');
    const heldBounds = await page.locator('#held-1').evaluate(el => ({text:el.textContent,right:el.getBoundingClientRect().right,parentRight:el.parentElement.getBoundingClientRect().right,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}));
    assert.equal(heldBounds.text,'切好的洋葱'); assert(heldBounds.right<=heldBounds.parentRight+1); assert(heldBounds.scrollWidth<=heldBounds.clientWidth+1);
    await page.locator('#fullscreen').click(); assert.equal(await page.evaluate(() => !!document.fullscreenElement), true); await page.waitForTimeout(200);
    const full = await page.evaluate(() => ({root:document.fullscreenElement.className,sidebar:JSON.parse(JSON.stringify(document.querySelector('.sidebar').getBoundingClientRect())),stage:JSON.parse(JSON.stringify(document.querySelector('#stage').getBoundingClientRect())),width:innerWidth,height:innerHeight}));
    assert.equal(full.root,'workspace'); assert(full.sidebar.width>0&&full.sidebar.right<=full.width+1); assert(full.stage.bottom<=full.height+1); report.fullscreen=full;
    await screenshot('fullscreen-1280.png');
    await page.locator('#fullscreen').click(); report.checks.push('Fullscreen preserves visible order sidebar and play area; P2 long held-item label does not overflow');
    await page.locator('#restart').click(); s = await checkpoint('reset');
    assert.equal(s.status, 'ready'); assert.equal(s.timeLeft, 180); assert.equal(s.score, 0); assert.equal(s.served, 0); assert.equal(s.missed, 0);
    assert.equal(s.cleanPlates, 2); assert.equal(s.dirtyPlates, 0); assert.equal(s.plateReturns.length, 0);
    assert(s.stations.every(v => v.item === null && v.progress === 0 && (!v.pot || v.pot.count === 0)));
    assert.deepEqual(s.players.map(p => [p.x, p.y, p.held]), [[430, 478, null], [570, 478, null]]);
    report.checks.push('Reset restores ready state, full clock, initial orders, two clean plates, empty worktops and pots');
    await page.keyboard.press('Enter'); assert.equal((await snap()).status, 'playing');
    for (const [width, height] of [[1440, 1000], [1280, 720], [960, 540], [390, 844]]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
      const layout = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, viewport: innerWidth, scrollHeight: document.documentElement.scrollHeight, sidebarScroll: document.querySelector('.sidebar').scrollHeight, sidebarClient: document.querySelector('.sidebar').clientHeight, canvas: JSON.parse(JSON.stringify(document.querySelector('canvas').getBoundingClientRect())), stage: JSON.parse(JSON.stringify(document.querySelector('#stage').getBoundingClientRect())) }));
      assert(layout.scrollWidth <= width, `horizontal overflow at ${width}`); assert(layout.canvas.width > 0 && layout.canvas.height > 0);
      if (width === 1280 || width === 960) assert(layout.stage.bottom <= height + 1, `game not fully visible at ${width}×${height}`);
      report.layouts.push({ width, height, ...layout }); await screenshot(`layout-${width}.png`);
    }
    report.checks.push('Four viewport widths retain canvas and have no horizontal overflow; 1280×720/960×540 show full play area');
    assert.deepEqual(report.errors, []); assert(requests.every(url => url.startsWith(base)), 'Unexpected external runtime request');
    report.requests = [...new Set(requests)]; report.completedAt = new Date().toISOString(); report.passed = true;
    report.sourceHashes = frozenHashes;
    const finalHashes = Object.fromEntries(sourceFiles.map(f => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')]));
    assert.deepEqual(finalHashes,frozenHashes,'Source changed during browser QA; rerun after freezing source');
    fs.writeFileSync(path.join(attemptDir, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    // Preserve every attempt. The root report points to the final successful run for reviewers.
    fs.writeFileSync(path.join(output, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    for (const file of fs.readdirSync(attemptDir).filter(f => f.endsWith('.png'))) fs.copyFileSync(path.join(attemptDir, file), path.join(output, file));
    console.log(JSON.stringify({ passed: report.checks.length, checks: report.checks, errors: report.errors, attemptDir }, null, 2));
  } catch (error) {
    report.passed = false; report.failure = String(error.stack || error); report.completedAt = new Date().toISOString();
    try { report.failureState = await snap(); await screenshot('failure.png'); } catch {}
    fs.writeFileSync(path.join(attemptDir, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
