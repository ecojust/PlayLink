// Run with desktop's Playwright installation. The real entry, radio, input and
// both bridges run in cross-origin frames. Only the GPU scene is a test double.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '../../../desktop/node_modules/playwright/index.mjs';

const parentOrigin = 'http://127.0.0.1:1429';
const gameOrigin = 'http://127.0.0.1:48731';
const gameId = process.argv[2] || 'horizon-drive';
assert.ok(['horizon-drive', 'lujiazui-drive'].includes(gameId), 'Expected a supported driving game ID');
const gameUrl = `${gameOrigin}/${gameId}/tv.html`;
const assetPath = new RegExp(`^(?:${gameId}/)?[\\w.-]+$`);
const root = new URL('../../../game-library/web/', import.meta.url);
const scene = `
  const events = new EventTarget(), state = {paused:false, cameraMode:'cockpit'};
  const bus = {on:(name, fn) => events.addEventListener(name, fn), emit:name => events.dispatchEvent(new Event(name))};
  window.pauseChanges = [];
  bus.on('pause:toggle', () => {state.paused = !state.paused; pauseChanges.push(state.paused);});
  window.addEventListener('message', event => {
    if (event.source === parent && event.data?.type === 'puretv:controller-state') window.lastRevision = event.data.state.revision;
  });
  const pause = document.createElement('aside');
  pause.innerHTML = '<div class="hd-pause__panel"><button>Resume</button></div>';
  document.body.append(pause);
  const panel = () => ({open:false, el:document.createElement('div')});
  const ac = new AudioContext();
  window.__app = {ctx:{state, events:bus}, controls:{release(){}},
    hud:{pauseMenu:{el:pause}, help:panel(), drawer:panel(), photo:panel(), soundHint:document.createElement('button')},
    audio:{muted:false, volume:0.5, ac, get started() {return ac.state === 'running';}, resume:() => ac.resume()}};
  addEventListener('pagehide', e => { if (!e.persisted) ac.close(); });
`;
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, headless:true,
  args:['--autoplay-policy=no-user-gesture-required']});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const AudioElement = window.Audio;
    window.Audio = class extends AudioElement {
      constructor(...args) { super(...args); window.testRadio = this; }
    };
  });
  await page.route(parentOrigin + '/', route => route.fulfill({contentType:'text/html',
    body:'<button id="toolbar">Toolbar</button><script>window.ready=0;window.departures=[];window.addEventListener("message", e => {if(e.data.type === "puretv:game-ready") window.ready++;if(e.data.type === "left") departures.push(e.data);});</script>'}));
  await page.route(gameOrigin + '/**', async route => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!assetPath.test(path)) return route.abort();
    const type = {html:'text/html', js:'text/javascript', css:'text/css', mp3:'audio/mpeg'}[path.split('.').pop()];
    const body = path === `${gameId}/horizon-drive.js` ? scene : await readFile(new URL(path, root));
    await route.fulfill({contentType:type, body});
  });
  await page.goto(parentOrigin);
  for (let round = 1; round <= 3; round++) {
    let revision = 0;
    let counters = {};
    const player = {id:1, controllerId:'pad', transport:round === 2 ? 'phone' : 'wifi', connected:true, session:String(round), cancelSeq:0};
    const message = data => page.evaluate(({data, origin}) =>
      document.querySelector('iframe').contentWindow.postMessage(data, origin), {data, origin:gameOrigin});
    const activity = active => message({type:'puretv:game-activity', active});
    const state = (buttons = {}, increments = {}, connected = true) => {
      for (const key of Object.keys(increments)) counters[key] = (counters[key] || 0) + increments[key];
      return message({type:'puretv:controller-state', state:{revision:revision++,
        players:[{...player, connected, buttons, buttonCounters:{...counters}}]}});
    };
    await page.evaluate(src => {
      const frame = document.createElement('iframe');
      frame.src = src;
      frame.allow = 'gamepad; autoplay';
      document.body.append(frame);
    }, gameUrl);
    await page.waitForFunction(round => window.ready === round, round);
    const frame = page.frames().find(frame => frame.url() === gameUrl);
    await state();
    await activity(true);
    await frame.waitForFunction(() => !!window.__app?.controls._readGamepad);
    // The iframe remains DOM-blurred for the rest of the run, like the native fullscreen transition.
    await page.locator('iframe').focus();
    await page.locator('#toolbar').focus();
    await frame.waitForFunction(() => !document.hasFocus());
    const wait = predicate => frame.waitForFunction(predicate, undefined, {timeout:5000});
    const received = () => frame.waitForFunction(number => window.lastRevision === number, revision - 1, {polling:10});
    // Native full-screen transitions can deliver several host events without an intervening paint.
    const holdFrames = () => frame.evaluate(() => {
      const raf = window.requestAnimationFrame.bind(window), callbacks = [];
      window.requestAnimationFrame = callback => callbacks.push(callback);
      window.releaseFrames = () => {
        window.requestAnimationFrame = raf;
        callbacks.forEach(callback => raf(callback));
      };
      return new Promise(raf);
    });
    const releaseFrames = () => frame.evaluate(() => window.releaseFrames());
    const driving = () => window.__app.controls._readGamepad().throttle > 0;
    const playing = () => !window.__app.ctx.state.paused && window.__app.audio.started && !window.testRadio.paused;
    await wait(playing);
    await wait(() => window.testRadio.currentTime > 0);
    // A sibling or the child itself cannot impersonate the Manager.
    await frame.evaluate(() => window.postMessage({type:'puretv:game-activity', active:false}, location.origin));
    await frame.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await frame.evaluate(() => window.PlayLinkPC.active), true);
    await state({UP:true}, {UP:1});
    await wait(driving);
    await activity(false);
    await wait(() => window.__app.ctx.state.paused && !window.__app.audio.started && window.testRadio.paused);
    await activity(true);
    await wait(playing);
    assert.equal(await frame.evaluate(driving), false, 'held throttle stays cancelled');
    await state();
    await state({UP:true}, {UP:1});
    await wait(driving);
    await state({}, {START:1});
    await wait(() => window.__app.ctx.state.paused && window.testRadio.paused);
    await holdFrames();
    await activity(false);
    await frame.waitForFunction(() => !window.PlayLinkPC.active, undefined, {polling:10});
    await activity(true);
    await frame.waitForFunction(() => window.PlayLinkPC.active, undefined, {polling:10});
    assert.equal(await frame.evaluate(() => window.__app.ctx.state.paused), true, 'manual pause survives focus');
    await state({}, {START:1});
    await received();
    await releaseFrames();
    await wait(playing);
    const beforeTaps = await frame.evaluate(() => window.pauseChanges.length);
    await holdFrames();
    await state({START:true}, {START:1});
    await state();
    await state({START:true}, {START:1});
    await state();
    await received();
    await releaseFrames();
    await frame.waitForFunction(count => window.pauseChanges.length >= count + 2, beforeTaps, {timeout:5000});
    assert.deepEqual(await frame.evaluate(count => window.pauseChanges.slice(count), beforeTaps), [true, false]);
    await wait(playing);
    await state({}, {}, false);
    await wait(() => window.__app.ctx.state.paused);
    // A reconnected controller may resume without a keyboard or mouse gesture.
    player.session += '-new';
    await holdFrames();
    await state();
    await state({}, {START:1});
    await received();
    await releaseFrames();
    await wait(playing);
    await frame.evaluate(() => window.addEventListener('pagehide', () => {
      parent.postMessage({type:'left', detachedControls:!window.PureGame,
        releasedRadio:window.testRadio.paused && !window.testRadio.hasAttribute('src')}, '*');
    }, {once:true}));
    await page.locator('iframe').evaluate(frame => frame.remove());
    assert.equal(frame.isDetached(), true);
    await page.waitForFunction(round => departures.length === round, round);
    assert.deepEqual(await page.evaluate(() => departures.at(-1)), {
      type:'left', detachedControls:true, releasedRadio:true
    });
  }
  assert.deepEqual(errors, []);
  console.log(`PASS: three cross-origin ${gameId} sessions recover wireless input, cockpit radio and Web Audio while the toolbar holds focus.`);
} finally {
  await browser.close();
}
