// Browser QA uses normal keyboard / virtual controller inputs, never changes game state.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const output = resolve(process.env.MINI4WD_QA_OUTPUT || 'reference/docs/guide/mini4wd-3d/reports');
const base = process.env.PLAYLINK_BASE_URL || 'http://127.0.0.1:8765';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const results = [], errors = [], httpErrors = [];
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
const page = await context.newPage();
page.setDefaultTimeout(45000);
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) httpErrors.push([response.status(), response.url()]); });
const snapshot = () => page.evaluate(() => window.__mini4wd);
const condition = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 45000 });
const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function check(name, fn) {
  const started = Date.now();
  try { const detail = await fn(); results.push({ name, passed: true, durationMs: Date.now() - started, detail }); console.log('PASS', name); }
  catch (error) { results.push({ name, passed: false, error: error.message }); await page.screenshot({ path: resolve(output, 'failure.png') }); throw error; }
  finally { await writeFile(resolve(output, 'browser.json'), JSON.stringify({ tests: results, errors, httpErrors, physicalTvTested: false, physicalPhoneTested: false, physicalControllerTested: false }, null, 2) + '\n'); }
}
const go = async (entry = 'tv.html') => { await page.goto(`${base}/mini4wd-3d/${entry}?lang=en`); await condition(() => window.__mini4wd && !__mini4wd.renderError); await frames(); };
const bounds = () => page.evaluate(() => ({ width: innerWidth, height: innerHeight, documentOverflow: document.documentElement.scrollWidth > innerWidth,
  arena: (() => { const r = document.querySelector('#arena').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })(),
  menu: (() => {const e=document.querySelector('.menu-panel');return {scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};})() }));
try {
  await check('English system and legacy language query keep Chinese game UI', async () => {
    await go(); assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    assert.match(await page.locator('#menu-title').innerText(), /激斗四驱车/);
    assert.equal((await snapshot()).screen, 'menu'); await page.screenshot({ path: resolve(output, 'menu-1280.png') }); return await bounds();
  });
  await check('Keyboard selects and starts from the normal menu', async () => {
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    await condition(() => __mini4wd.screen === 'play'); assert.equal((await snapshot()).playerCount, 1);
  });
  await check('Keyboard steering and acceleration move the actual car', async () => {
    const before = (await snapshot()).world.cars[0];
    await page.keyboard.down('KeyS'); await page.keyboard.down('KeyJ');
    await condition(z => __mini4wd.world.cars[0].z > z + 8, before.z);
    await page.keyboard.up('KeyS'); await page.keyboard.up('KeyJ');
    const after = (await snapshot()).world.cars[0]; assert.equal(after.paint, '#42b9ef'); return { before, after };
  });
  await check('Brake slows the car and pause freezes the simulation', async () => {
    await page.keyboard.down('KeyK'); await condition(() => Math.hypot(__mini4wd.world.cars[0].vx, __mini4wd.world.cars[0].vz) < .3);
    await page.keyboard.press('Escape'); const before = await snapshot();
    await frames(); assert.equal((await snapshot()).world.time, before.world.time);
    assert.equal(before.screen, 'pause'); assert.equal(before.inputs[0].gas, false);
    await page.keyboard.up('KeyK'); await page.keyboard.press('Escape'); await condition(() => __mini4wd.screen === 'play');
    assert.equal((await snapshot()).inputs[0].brake, false);
  });
  await check('Camera switching and actual gameplay capture', async () => {
    await page.keyboard.press('KeyC'); await frames(); assert.equal((await snapshot()).cameras[0], 'overview');
    await page.keyboard.press('KeyC'); await frames();
    await page.screenshot({ path: resolve(output, 'play-1280.png') });
  });
  await check('Blur pauses without retaining throttle; user explicitly resumes', async () => {
    await page.keyboard.down('KeyJ'); await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await condition(() => __mini4wd.screen === 'pause'); assert.equal((await snapshot()).inputs[0].gas, false);
    await page.keyboard.up('KeyJ'); await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    assert.equal((await snapshot()).screen, 'pause'); await page.keyboard.press('Escape');
  });
  await check('Campaign checkpoint survives a reload', async () => {
    await go(); assert.equal(await page.locator('#continue-button').isVisible(), true);
    assert.match(await page.locator('#continue-button').innerText(), /第 1 关/);
  });
  // Virtual standard gamepads exercise the real shared SDK through navigator.getGamepads.
  await page.addInitScript(() => {
    window.__qaPads = [0,1].map(index => ({ id: `QA standard controller ${index+1}`, index, connected:true, mapping:'standard', timestamp:1,
      axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})) }));
    Object.defineProperty(navigator, 'getGamepads', {value:()=>window.__qaPads});
  });
  const setPad = (index, button, pressed) => page.evaluate(({index,button,pressed}) => {const pad=__qaPads[index];pad.buttons[button]={pressed,touched:pressed,value:pressed?1:0};pad.timestamp++;}, {index,button,pressed});
  const tap = async (index, button) => { await setPad(index,button,true); await frames(); await setPad(index,button,false); await frames(); };
  await check('Two standard controllers navigate menu and start without mouse', async () => {
    await go(); await condition(() => __mini4wd.players.every(player => player.device));
    await tap(0,13); // select players
    await tap(0,15); // two players
    await condition(() => __mini4wd.options.players === 2);
    await tap(0,13); await tap(0,15); // first car -> flying fox
    await tap(0,9); await condition(() => __mini4wd.screen === 'play');
    const state=await snapshot(); assert.equal(state.playerCount,2); assert.equal(state.world.cars[0].model,1);
    assert.equal(state.world.cars[1].paint,'#f3c44d');
  });
  await check('Split-screen controllers independently accelerate and steer', async () => {
    await setPad(1,1,true); // park second player
    await frames(); const start=await snapshot();
    await setPad(0,13,true); await setPad(0,0,true);
    await condition(z=>__mini4wd.world.cars[0].z>z+5,start.world.cars[0].z);
    assert.equal((await snapshot()).inputs[1].brake,true);
    await setPad(1,1,false); await setPad(1,15,true); await setPad(1,0,true);
    await condition(x=>__mini4wd.world.cars[1].x>x+4,start.world.cars[1].x);
    await page.screenshot({path:resolve(output,'split-1280.png')});
    for(const [i,k]of [[0,13],[0,0],[1,15],[1,0]])await setPad(i,k,false);
    return (await snapshot()).world.cars.filter(c=>!c.bot);
  });
  await check('Disconnect keeps the other controller in its original seat and freezes play', async () => {
    const before=await bounds();await page.evaluate(()=>{__qaPads[0]=null;});
    await condition(()=>__mini4wd.screen==='pause'&&!__mini4wd.players[0].device);
    const state=await snapshot();assert.equal(state.players[1].device.controllerId,'QA standard controller 2');
    assert.deepEqual((await bounds()).arena,before.arena);
    const time=state.world.time;await frames();assert.equal((await snapshot()).world.time,time);
    await tap(1,9);await condition(()=>__mini4wd.screen==='play');
  });
  await check('960x540 split gameplay and menu have no page overflow', async () => {
    await page.setViewportSize({width:960,height:540});await frames();
    const layout=await bounds();assert.equal(layout.documentOverflow,false);assert.ok(layout.arena.height>350);
    await page.screenshot({path:resolve(output,'split-960.png')});
    await tap(1,9);await page.screenshot({path:resolve(output,'pause-960.png')});return layout;
  });
  await check('720x480 connection layout remains bounded', async () => {
    await page.setViewportSize({width:720,height:480});await frames();const layout=await bounds();assert.equal(layout.documentOverflow,false);
    await page.screenshot({path:resolve(output,'pause-720.png')});return layout;
  });
  await check('No page or HTTP failures during desktop input checks', async () => {assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);});
} finally {
  await context.close(); await browser.close();
}
