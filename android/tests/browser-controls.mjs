import {checkSensitivity} from './sensitivity-ui.mjs';
// Simulated game transport tests. Real hosted-game checks live in browser-smoke.mjs.
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {installNativeFixture, gameOrigin} from './native-fixture.mjs';

const assets = new URL('../app/src/main/assets/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('catalog.json', assets), 'utf8'));
const output = process.env.MOBILE_QA_OUTPUT || '/workspace/scratch/mobile-qa';
await mkdir(output, {recursive:true});
const server = createServer(async (req, res) => {
  try {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!['index.html', 'app.js', 'controls.js', 'styles.css', 'catalog.json', 'gamepad-settings.js', 'gamepad-settings.css'].includes(name)) throw Error();
    res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.json') ? 'application/json' : 'text/html');
    res.end(await readFile(new URL(name, assets)));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox', '--disable-dev-shm-usage']});
const context = await browser.newContext({viewport:{width:915, height:412}, hasTouch:true, isMobile:true});
const page = await context.newPage();
page.setDefaultTimeout(8000);
const cdp = await context.newCDPSession(page);
const checks = [], errors = [];
page.on('pageerror', error => errors.push(error.message));
let ready = true, holdNavigation = false;
const heldNavigations = [];
function fulfillGame(route) {
  return route.fulfill({contentType:'text/html', body:`<!doctype html><html><body>Simulated game transport<script>
    window.samples = [];
    addEventListener('message', event => {
      if (event.data?.type === 'puretv:controller-state') {
        window.samples.push({state:event.data.state, focused:document.hasFocus()});
        window.latest = event.data.state;
      }
    });
    ${ready ? "parent.postMessage({type:'puretv:game-ready'}, '*');" : ''}
  </script></body></html>`});
}
async function openPending() {
  ready = false;
  const navigation = page.waitForEvent('framenavigated', {
    predicate: frame => frame.url().includes('/tetris/tv.html')
  });
  await page.locator('.game-card').click();
  const frame = await navigation;
  await frame.waitForLoadState();
  return frame;
}
async function nativeError(kind, code, url) {
  await page.evaluate(({kind, code, url}) => PlayLinkMobile.loadError({
    kind, code, url:url || document.querySelector('iframe').src
  }), {kind, code, url});
}
try {
  await installNativeFixture(page, catalog);

  await page.route('https://raw.githubusercontent.com/**', route => route.abort());
  await page.route('https://ecojust.github.io/**', route => route.abort());
  await page.route(`${gameOrigin}/**`, route => {
    if (!route.request().url().includes('/tv.html')) return route.fulfill({status:204, body:''});
    if (holdNavigation) { heldNavigations.push(route); return; }
    return fulfillGame(route);
  });
  await page.goto(`http://localhost:${server.address().port}`);
  await checkSensitivity(page, '#stick-settings-open');
  checks.push('settings open, adjust, save and cancel via gamepad; keyboard preserved');
  await page.locator('#stick-settings-open').tap();
  await page.screenshot({path:output + '/stick-settings-landscape.png'});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:output + '/stick-settings-portrait.png'});
  await page.setViewportSize({width:915,height:412});
  const range = page.locator('#stick-settings [data-stick=aim]');
  await range.tap({position:{x:40,y:22}});
  const touchValue = await range.inputValue();
  assert.notEqual(touchValue, '1');
  await page.locator('#stick-settings').getByRole('button', {name:'保存', exact:true}).tap();
  checks.push('touch adjusts and saves sensitivity');
  await page.clock.install();
  await page.locator('#search').fill('Tetris');
  await page.locator('.game-card').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden);
  let frame = page.frames().find(frame => frame.url().includes('/tetris/tv.html'));
  assert.equal(new URL(frame.url()).searchParams.get('playlinkAimSensitivity'), touchValue);
  await frame.waitForFunction(() => window.latest?.players.length === 1);
  assert.ok(await frame.evaluate(() => Object.values(samples[0].state.players[0].buttons).every(value => !value)));
  checks.push('simulated handshake receives neutral initial state');

  const stick = await page.locator('#stick').boundingBox();
  const button = await page.locator('[data-key="A"]').boundingBox();
  const direction = {id:1, x:stick.x + 8, y:stick.y + stick.height / 2};
  const action = {id:2, x:button.x + button.width / 2, y:button.y + button.height / 2};
  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[direction]});
  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[direction, action]});
  await frame.waitForFunction(() => latest.players[0].buttons.LEFT && latest.players[0].buttons.A);
  assert.equal(await frame.evaluate(() => samples.at(-1).focused), true);
  assert.equal(await frame.evaluate(() => latest.players[0].buttonCounters.A), 1);
  checks.push('two simultaneous touch pointers hold direction and A without blurring game');
  await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[action]});
  await frame.waitForFunction(() => latest.players[0].buttons.LEFT && !latest.players[0].buttons.A);
  checks.push('releasing one touch preserves the other held direction');
  await cdp.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
  await frame.waitForFunction(() => Object.values(latest.players[0].buttons).every(value => !value));
  checks.push('OS touch cancellation releases all buttons');

  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[action]});
  await frame.waitForFunction(() => latest.players[0].buttons.A);
  const reloadEpoch = await frame.evaluate(() => latest.players[0].cancelSeq);
  await frame.evaluate(() => parent.postMessage({type:'puretv:game-ready'}, '*'));
  await frame.waitForFunction(previous => latest.players[0].cancelSeq > previous &&
    Object.values(latest.players[0].buttons).every(value => !value), reloadEpoch);
  assert.equal(await page.locator('[data-key="A"]').getAttribute('class'), 'key-a');
  assert.equal(await page.locator('#loading').isVisible(), false);
  assert.equal(await page.locator('#game-error').isVisible(), false);
  await cdp.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
  checks.push('repeated ready from a reinitialized game receives a fresh neutral baseline and clears held visuals');

  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[action]});
  await frame.waitForFunction(() => latest.players[0].buttons.A);
  const epoch = await frame.evaluate(() => latest.players[0].cancelSeq);
  await page.evaluate(() => PlayLinkMobile.pause());
  await frame.waitForFunction(() => !latest.inputEnabled && !latest.players[0].buttons.A);
  assert.ok(await frame.evaluate(previous => latest.players[0].cancelSeq > previous, epoch));
  await cdp.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
  await page.evaluate(() => PlayLinkMobile.resume());
  await frame.waitForFunction(() => latest.inputEnabled && Object.values(latest.players[0].buttons).every(value => !value));
  checks.push('native pause/resume changes cancellation epoch and never replays held input');

  await page.evaluate(() => {
    const game = document.querySelector('iframe').contentWindow;
    dispatchEvent(new MessageEvent('message', {source:game, origin:'https://attacker.invalid', data:{type:'puretv:game-exit'}}));
    dispatchEvent(new MessageEvent('message', {source:window, origin:'https://games.playlink.local', data:{type:'puretv:game-exit'}}));
  });
  assert.equal(await page.locator('iframe').count(), 1);
  await frame.evaluate(() => parent.postMessage({type:'puretv:game-exit'}, '*'));
  await page.waitForFunction(() => document.querySelector('iframe') === null);
  checks.push('exit messages require both exact iframe source and expected origin');

  frame = await openPending();
  assert.equal(await page.locator('#loading').isVisible(), true);
  assert.equal(await page.locator('#load-progress').getAttribute('value'), null);
  assert.equal(await page.locator('#touch-controls').isVisible(), true);
  assert.equal(await page.locator('[data-key="A"]').isDisabled(), true);
  await page.locator('[data-key="A"]').dispatchEvent('pointerdown', {pointerId:41, pointerType:'touch'});
  assert.equal(await frame.evaluate(() => samples.length), 0);
  await page.clock.fastForward(31000);
  assert.equal(await page.locator('#game-error').isVisible(), false);
  assert.match(await page.locator('#loading-elapsed').innerText(), /31/);
  checks.push('loading shows truthful indeterminate progress and elapsed time with visible inactive controls');
  await page.clock.fastForward(15000);
  assert.equal(await page.locator('#game-error').isVisible(), true);
  assert.equal(await page.locator('#loading').isVisible(), false);
  checks.push('missing game handshake times out after its own grace period with retry and return actions');
  ready = true;
  await page.locator('#retry-game').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden);
  frame = page.frames().find(frame => frame.url().includes('/tetris/tv.html'));
  await frame.waitForFunction(() => window.latest?.players.length === 1);
  assert.ok(await frame.evaluate(() => Object.values(latest.players[0].buttons).every(value => !value)));
  assert.equal(await page.locator('[data-key="A"]').isEnabled(), true);
  checks.push('retry replaces failed game and initializes fresh neutral input');
  await page.locator('#exit-game').click();

  holdNavigation = true;
  const slowRequest = page.waitForRequest(request => request.url().includes('/tetris/tv.html'));
  await page.locator('.game-card').click();
  await slowRequest;
  assert.equal(await page.locator('#loading').isVisible(), true);
  await page.clock.fastForward(31000);
  assert.equal(await page.locator('#game-error').isVisible(), false);
  assert.match(await page.locator('#loading-elapsed').innerText(), /31/);
  await page.screenshot({path:output + '/loading-slow-915.png'});
  await page.setViewportSize({width:640, height:360});
  await page.screenshot({path:output + '/loading-slow-640.png'});
  await page.setViewportSize({width:915, height:412});
  holdNavigation = false;
  for (const route of heldNavigations.splice(0)) await fulfillGame(route);
  await page.waitForFunction(() => document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden);
  checks.push('slow navigation is not rejected at the old 30 second deadline and can still become playable');
  await page.locator('#exit-game').click();

  for (const scenario of [{kind:'network', code:-2, text:/地址|解析|网络/}, {kind:'http', code:404, text:/404/}, {kind:'tls', code:3, text:/证书|安全/}]) {
    frame = await openPending();
    await nativeError(scenario.kind, scenario.code);
    assert.equal(await page.locator('#game-error').isVisible(), true);
    assert.equal(await page.locator('#loading').isVisible(), false);
    assert.match(await page.locator('#game-error').innerText(), scenario.text);
    assert.equal(await page.locator('[data-key="A"]').isDisabled(), true);
    await frame.evaluate(() => parent.postMessage({type:'puretv:game-ready'}, '*'));
    await page.clock.runFor(50);
    assert.equal(await page.locator('#game-error').isVisible(), true);
    assert.equal(await frame.evaluate(() => samples.length), 0);
    if (scenario.kind === 'network') {
      await page.screenshot({path:output + '/loading-error-915.png'});
      await page.setViewportSize({width:640, height:360});
      await page.screenshot({path:output + '/loading-error-640.png'});
      await page.setViewportSize({width:915, height:412});
    }
    await page.locator('#return-library').click();
    assert.equal(await page.locator('#library').isVisible(), true);
    assert.equal(await page.locator('iframe').count(), 0);
  }
  checks.push('native DNS, HTTP and TLS failures display specific errors and remain terminal after late game readiness');

  frame = await openPending();
  const failedUrl = await page.locator('iframe').getAttribute('src');
  await nativeError('http', 503);
  const retriedNavigation = page.waitForEvent('framenavigated', {
    predicate: frame => frame.url().includes('/tetris/tv.html') && frame.url() !== failedUrl
  });
  await page.locator('#retry-game').click();
  frame = await retriedNavigation;
  await frame.waitForLoadState();
  assert.notEqual(frame.url(), failedUrl);
  await nativeError('http', 404, failedUrl);
  await nativeError('network', -2, 'https://attacker.invalid/tv.html');
  assert.equal(await page.locator('#game-error').isVisible(), false);
  assert.equal(await page.locator('#loading').isVisible(), true);
  await frame.evaluate(() => parent.postMessage({type:'puretv:game-ready'}, '*'));
  await page.waitForFunction(() => document.querySelector('#loading').hidden);
  await nativeError('network', -2);
  assert.equal(await page.locator('#game-error').isVisible(), false);
  checks.push('retry rejects stale and foreign errors, and errors arriving after successful reveal cannot replace the game');
  await page.locator('#exit-game').click();

  holdNavigation = true;
  const stalledRequest = page.waitForRequest(request => request.url().includes('/tetris/tv.html'));
  await page.locator('.game-card').click();
  await stalledRequest;
  await page.clock.fastForward(121000);
  assert.equal(await page.locator('#game-error').isVisible(), true);
  assert.match(await page.locator('#game-error').innerText(), /超时|连接/);
  await page.locator('#return-library').click();
  holdNavigation = false;
  for (const route of heldNavigations.splice(0)) await route.abort();
  await page.clock.fastForward(121000);
  assert.equal(await page.locator('#library').isVisible(), true);
  assert.equal(await page.locator('#player').isVisible(), false);
  checks.push('stalled navigation has a bounded timeout, and returning cancels its loading lifecycle');
  await page.evaluate(() => { NativeFixture.autoPrepare = false; });
  await page.locator('.game-card').click();
  let download = await page.evaluate(() => NativeFixture.commands.filter(item => item.op === 'prepare').at(-1));
  assert.equal(await page.locator('iframe').count(), 0);
  await page.evaluate(command => NativeFixture.emit({type:'download', ...command, phase:'downloading',
    downloadedBytes:1048576, totalBytes:4194304, completedFiles:2, totalFiles:8}), download);
  assert.equal(await page.locator('#load-progress').evaluate(progress => progress.value / progress.max), .25);
  assert.match(await page.locator('#download-progress').innerText(), /25/);
  await page.screenshot({path:output + '/download-progress-915.png'});
  await page.setViewportSize({width:640, height:360});
  await page.screenshot({path:output + '/download-progress-640.png'});
  await page.setViewportSize({width:915, height:412});
  await page.locator('#cancel-loading').click();
  assert.equal(await page.locator('#library').isVisible(), true);
  assert.equal(await page.evaluate(requestId => NativeFixture.commands.some(item => item.op === 'cancel' && item.requestId === requestId), download.requestId), true);
  await page.evaluate(command => NativeFixture.emit({type:'prepared', ...command,
    url:`https://games.playlink.local/${command.id}/web/${command.id}/tv.html`}), download);
  assert.equal(await page.locator('iframe').count(), 0);
  checks.push('download reports actual byte progress, and cancellation rejects a late prepared event');

  await page.locator('.game-card').click();
  const nextDownload = await page.evaluate(() => NativeFixture.commands.filter(item => item.op === 'prepare').at(-1));
  assert.notEqual(nextDownload.requestId, download.requestId);
  await page.evaluate(command => NativeFixture.emit({type:'download-error', ...command, message:'模拟校验失败，请重试。'}), download);
  assert.equal(await page.locator('#game-error').isVisible(), false);
  await page.evaluate(command => NativeFixture.emit({type:'download-error', ...command, message:'模拟校验失败，请重试。'}), nextDownload);
  assert.match(await page.locator('#game-error').innerText(), /校验失败/);
  assert.equal(await page.locator('iframe').count(), 0);
  await page.locator('#retry-game').click();
  download = await page.evaluate(() => NativeFixture.commands.filter(item => item.op === 'prepare').at(-1));
  assert.notEqual(nextDownload.requestId, download.requestId);
  await page.evaluate(command => NativeFixture.emit({type:'download', ...command, phase:'verifying',
    downloadedBytes:4194304, totalBytes:4194304, completedFiles:8, totalFiles:8}), download);
  assert.equal(await page.locator('iframe').count(), 0);
  await page.evaluate(command => NativeFixture.emit({type:'prepared', ...command,
    url:'https://attacker.invalid/tv.html'}), download);
  assert.equal(await page.locator('#game-error').isVisible(), true);
  assert.equal(await page.locator('iframe').count(), 0);
  await page.locator('#retry-game').click();
  download = await page.evaluate(() => NativeFixture.commands.filter(item => item.op === 'prepare').at(-1));
  ready = true;
  await page.evaluate(command => NativeFixture.emit({type:'prepared', ...command,
    url:`https://games.playlink.local/${command.id}/web/${command.id}/tv.html`}), download);
  await page.waitForFunction(() => document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden);
  assert.ok((await page.locator('iframe').getAttribute('src')).startsWith(gameOrigin + '/'));
  checks.push('only a verified prepared event creates the local game frame; failed and stale downloads cannot start it');
  await page.locator('#exit-game').click();

  await page.evaluate(() => NativeFixture.emit({type:'controllers', devices:[{id:7, name:'Native Bluetooth pad'}]}));
  assert.match(await page.locator('#library-controller-status').innerText(), /Native Bluetooth pad/);
  await page.evaluate(() => {
    NativeFixture.emit({type:'controllers', devices:[]});
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [{id:'Browser USB pad', connected:true}]});
    dispatchEvent(new Event('gamepadconnected'));
  });
  assert.match(await page.locator('#library-controller-status').innerText(), /Browser USB pad/);
  await page.evaluate(() => { NativeFixture.autoPrepare = true; });
  await page.locator('.game-card').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden);
  assert.match(await page.locator('#player-controller-status').innerText(), /Browser USB pad/);
  assert.equal(await page.locator('#touch-controls').isVisible(), false);
  await page.locator('#toggle-controls').click();
  assert.equal(await page.locator('#touch-controls').isVisible(), true);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => []});
    dispatchEvent(new Event('gamepaddisconnected'));
  });
  assert.doesNotMatch(await page.locator('#player-controller-status').innerText(), /Browser USB pad/);
  assert.equal(await page.locator('#touch-controls').isVisible(), true);
  await page.locator('#exit-game').click();
  checks.push('native and standard controller connection status updates in the library and player without removing the manual touch toggle');
  await page.locator('.game-card').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden);
  await page.evaluate(() => {
    window.exitPad = {id:'Exit pad', connected:true, mapping:'standard', axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[exitPad]});
  });
  await page.clock.runFor(100);
  await page.evaluate(() => { exitPad.buttons[8].pressed = exitPad.buttons[9].pressed = true; });
  await page.clock.runFor(400);
  assert.equal(await page.locator('#player').isVisible(), true, 'A short chord must not exit');
  await page.clock.runFor(400);
  assert.equal(await page.locator('#library').isVisible(), true, 'Holding BACK+START exits without touch');
  assert.equal(await page.locator('#stick-settings').count(),0, 'Held START cannot reopen settings on exit');
  checks.push('held BACK+START returns to library without touch and does not reopen settings');
  assert.deepEqual(errors, []);
  await writeFile(output + '/browser-controls-report.json', JSON.stringify({simulatedTransport:true, physicalPhoneTested:false, checks, errors}, null, 2) + '\n');
  console.log(JSON.stringify({simulatedTransport:true, checks, errors}, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
