// Simulated game transport tests. Real hosted-game checks live in browser-smoke.mjs.
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const assets = new URL('../app/src/main/assets/', import.meta.url);
const output = process.env.MOBILE_QA_OUTPUT || '/workspace/scratch/mobile-qa';
await mkdir(output, {recursive:true});
const server = createServer(async (req, res) => {
  try {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!['index.html', 'app.js', 'controls.js', 'styles.css', 'catalog.json'].includes(name)) throw Error();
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
let ready = true;
try {
  await page.clock.install();
  await page.route('https://raw.githubusercontent.com/**', route => route.abort());
  await page.route('https://ecojust.github.io/**', route => {
    if (!route.request().url().includes('/tv.html')) return route.fulfill({status:204, body:''});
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
  });
  await page.goto(`http://localhost:${server.address().port}`);
  await page.locator('#search').fill('Tetris');
  await page.locator('.game-card').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden);
  let frame = page.frames().find(frame => frame.url().includes('/tetris/tv.html'));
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
    dispatchEvent(new MessageEvent('message', {source:window, origin:'https://ecojust.github.io', data:{type:'puretv:game-exit'}}));
  });
  assert.equal(await page.locator('iframe').count(), 1);
  await frame.evaluate(() => parent.postMessage({type:'puretv:game-exit'}, '*'));
  await page.waitForFunction(() => document.querySelector('iframe') === null);
  checks.push('exit messages require both exact iframe source and expected origin');

  ready = false;
  await page.locator('.game-card').click();
  await page.waitForFunction(() => document.querySelector('iframe')?.contentWindow !== null);
  frame = page.frames().find(frame => frame.url().includes('/tetris/tv.html'));
  await frame.waitForLoadState();
  await page.clock.fastForward(31000);
  assert.equal(await page.locator('#game-error').isVisible(), true);
  assert.equal(await page.locator('#loading').isVisible(), false);
  checks.push('missing game handshake times out with visible retry and return actions');
  ready = true;
  await page.locator('#retry-game').click();
  await page.waitForFunction(() => document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden);
  frame = page.frames().find(frame => frame.url().includes('/tetris/tv.html'));
  await frame.waitForFunction(() => window.latest?.players.length === 1);
  assert.ok(await frame.evaluate(() => Object.values(latest.players[0].buttons).every(value => !value)));
  checks.push('retry replaces failed game and initializes fresh neutral input');
  assert.deepEqual(errors, []);
  await writeFile(output + '/browser-controls-report.json', JSON.stringify({simulatedTransport:true, physicalPhoneTested:false, checks, errors}, null, 2) + '\n');
  console.log(JSON.stringify({simulatedTransport:true, checks, errors}, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
