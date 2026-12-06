import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {after, before, test} from 'node:test';
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';

const origin = 'https://playlink-shell.test';
const entry = origin + '/PlayLink/games/emberwake/tv.html';
const script = await readFile(new URL('./web-host.js', import.meta.url), 'utf8');
const css = await readFile(new URL('./web-host.css', import.meta.url), 'utf8');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:100%;height:100%;overflow:hidden}canvas{width:100%;height:100%;display:block;background:#324359}
</style><script>
window.playLinkPCConfig={};window.pads=[];
window.PlayLinkGamepad={getGamepads:()=>window.pads,subscribeHost:hooks=>{window.hostHooks=hooks;return()=>{}}};
</script><script src="../web-host.js"></script><script>
playLinkPCConfig.subscribe(()=>{});
</script></head><body><canvas aria-label="Game canvas"></canvas></body></html>`;
let browser;
before(async () => {
  browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
});
after(async () => { await browser?.close(); });

async function pageAt(viewport = {width:1280,height:720}, embedded = false, metadata = {status:404}) {
  const context = await browser.newContext({viewport,reducedMotion:'reduce',timezoneId:'Asia/Shanghai'});
  const page = await context.newPage();
  const metadataRequests = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => console.error('Shell page error:', error.message));
  await page.route(origin + '/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/web-host.js')) return route.fulfill({contentType:'application/javascript',body:script});
    if (path.endsWith('/web-host.css')) return route.fulfill({contentType:'text/css',body:css});
    if (path.endsWith('/build-info.json')) {
      metadataRequests.push(route.request().url());
      if (metadata.networkError) return route.abort();
      return route.fulfill({status:metadata.status || 200,contentType:'application/json',
        body:metadata.raw ?? JSON.stringify(metadata.body ?? {})});
    }
    if (path.endsWith('/tv.html')) return route.fulfill({contentType:'text/html',body:html});
    if (path === '/embed') return route.fulfill({contentType:'text/html',body:`<script>window.messages=[];addEventListener('message',e=>messages.push(e.data));</script><iframe src="${entry}"></iframe>`});
    return route.fulfill({contentType:'text/html',body:'<title>Game list</title>Game list'});
  });
  await page.goto(embedded ? origin + '/embed' : entry);
  return {page,context,metadataRequests};
}

const status = (frame, value) => frame.evaluate(detail => {
  window.dispatchEvent(new CustomEvent('playlink:save-status', {detail:{gameId:'emberwake',slot:'auto',operation:'save',reason:'timer',operationId:'one',...detail}}));
}, value);

test('standalone navigation reveals from the left edge and keyboard without reserving game space', async () => {
  const {page,context} = await pageAt();
  try {
    const nav = page.locator('#playlink-web-controls');
    const initial = await nav.boundingBox();
    assert.ok(Math.abs(initial.x + initial.width - 12) < 1, 'Only the left 12px handle is exposed: ' + JSON.stringify(initial));
    assert.ok(Math.abs(initial.y + initial.height / 2 - 360) < 1);
    const canvas = await page.locator('canvas').boundingBox();
    assert.deepEqual(canvas, {x:0,y:0,width:1280,height:720});
    await page.mouse.move(640, 1);
    assert.equal(await nav.getAttribute('data-open'), null, 'Top edge does not open navigation');
    await page.mouse.move(5, 360);
    await page.waitForFunction(() => document.querySelector('#playlink-web-controls').hasAttribute('data-open'));
    await page.mouse.move(640, 360);
    await page.waitForFunction(() => !document.querySelector('#playlink-web-controls').hasAttribute('data-open'));
    await page.keyboard.press('Tab');
    await page.getByRole('button', {name:'显示返回游戏列表按钮'}).waitFor();
    await page.waitForFunction(() => document.querySelector('#playlink-web-controls').hasAttribute('data-open'));
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'playlink-web-return');
    await page.keyboard.press('Escape');
    assert.equal(await nav.getAttribute('data-open'), null);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForURL(origin + '/PlayLink/');
  } finally { await context.close(); }
});

test('standalone status uses actual devices and save lifecycle, keeping overlapping saves busy', async () => {
  const {page,context} = await pageAt({width:360,height:640});
  try {
    const roster = page.locator('#playlink-web-controllers');
    const save = page.locator('#playlink-web-save');
    assert.equal(await roster.isVisible(), false);
    assert.equal(await save.isVisible(), false);
    await page.evaluate(() => { window.pads=[{index:0,id:'Hello Kitty USB',connected:true}]; });
    await page.waitForFunction(() => document.querySelector('#playlink-web-controllers').textContent === '已连接手柄 · Hello Kitty USB');
    await page.evaluate(() => hostHooks.onState({systemGamepads:true,players:[
      {id:1,controllerId:'gamepad-0',transport:'gamepad',connected:true,gamepad:{id:'Hello Kitty USB',index:0}}
    ]}));
    assert.equal(await roster.textContent(), '已连接手柄 · Hello Kitty USB', 'Client-managed pad is shown once');
    await status(page, {status:'saving'});
    assert.equal(await save.textContent(), '正在保存…');
    assert.equal(await save.getAttribute('aria-busy'), 'true');
    assert.equal(await save.evaluate(node => getComputedStyle(node).pointerEvents), 'none');
    if (process.env.PLAYLINK_SHELL_CAPTURE) {
      await page.mouse.move(5, 320);
      await page.screenshot({path:process.env.PLAYLINK_SHELL_CAPTURE});
    }
    await status(page, {operationId:'two',status:'saving'});
    await status(page, {status:'saved'});
    assert.equal(await save.getAttribute('aria-busy'), 'true');
    await status(page, {operationId:'two',status:'saved'});
    assert.equal(await save.textContent(), '已保存');
    assert.equal(await save.getAttribute('aria-busy'), 'false');
    const [saveBox,rosterBox] = await Promise.all([save.boundingBox(),roster.boundingBox()]);
    assert.ok(saveBox.y + saveBox.height <= rosterBox.y, 'Compact layout keeps save status clear of device roster');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    await save.waitFor({state:'hidden',timeout:3000});
    await status(page, {status:'loading',operation:'load'});
    assert.equal(await save.textContent(), '正在读取存档…');
    await status(page, {status:'error',operation:'load',error:'private storage diagnostic'});
    assert.equal(await save.textContent(), '读取存档失败');
    await status(page, {status:'skipped',operation:'load'});
    assert.equal(await save.isVisible(), false);
    await status(page, {gameId:'another-game',status:'saving'});
    assert.equal(await save.isVisible(), false);
    await page.evaluate(() => {window.pads=[];hostHooks.onDisconnect();});
    await roster.waitFor({state:'hidden'});
  } finally { await context.close(); }
});

test('embedded games forward save UI state without duplicate controls or saved/error payloads', async () => {
  const {page,context,metadataRequests} = await pageAt(undefined, true);
  try {
    const frame = page.frames().find(frame => frame.url() === entry);
    await frame.waitForFunction(() => !!window.hostHooks);
    await frame.evaluate(origin => hostHooks.onState({players:[]}, origin), origin);
    assert.equal(await frame.locator('#playlink-web-controls, #playlink-web-save, #playlink-web-controllers, #playlink-web-build').count(), 0);
    assert.equal(metadataRequests.length, 1, 'Embedded games read their own staged build information');
    await status(frame, {status:'error',error:'private diagnostic',data:{secret:'save payload'}});
    await page.waitForFunction(() => messages.some(message => message.type === 'playlink:save-status'));
    const [message] = await page.evaluate(() => messages.filter(message => message.type === 'playlink:save-status'));
    assert.deepEqual(message, {type:'playlink:save-status',gameId:'emberwake',slot:'auto',operation:'save',operationId:'one',status:'error',reason:'timer'});
  } finally { await context.close(); }
});

test('embedded entry reports its own build time or unknown without extra metadata or duplicate UI', async () => {
  const builtAt = '2026-12-06T14:18:43Z';
  const valid = {schemaVersion:1,gameId:'emberwake',builtAt,assetsSha256:'private-extra-field'};
  for (const [metadata,expected] of [
    [{body:valid},builtAt],
    [{body:{...valid,gameId:'another-game'}},null],
    [{networkError:true},null],
    [{status:404},null]
  ]) {
    const {page,context,metadataRequests} = await pageAt(undefined,true,metadata);
    try {
      await page.waitForFunction(() => messages.some(message => message.type === 'playlink:build-info'));
      const reports = await page.evaluate(() => messages.filter(message => message.type === 'playlink:build-info'));
      assert.deepEqual(reports, [{type:'playlink:build-info',gameId:'emberwake',builtAt:expected}]);
      assert.equal(metadataRequests.length, 1);
      const frame = page.frames().find(frame => frame.url() === entry);
      assert.equal(await frame.locator('#playlink-web-build, #playlink-web-controls').count(), 0);
    } finally { await context.close(); }
  }
});

test('standalone return panel displays this game build time in local time with its timezone', async () => {
  const builtAt = '2026-12-06T14:18:43Z';
  const {page,context,metadataRequests} = await pageAt({width:360,height:640}, false, {
    body:{schemaVersion:1,gameId:'emberwake',builtAt,assetsSha256:'a'.repeat(64)}
  });
  try {
    const nav = page.locator('#playlink-web-controls');
    const time = nav.locator('#playlink-web-build time');
    await time.waitFor({state:'attached'});
    assert.equal(await time.getAttribute('datetime'), builtAt);
    assert.match(await time.textContent(), /2026\/12\/06/);
    assert.match(await time.textContent(), /22:18:43/);
    assert.match(await time.textContent(), /GMT\+8/);
    assert.equal(await time.getAttribute('title'), '2026-12-06 14:18:43 UTC');
    assert.deepEqual(metadataRequests, [origin + '/PlayLink/games/emberwake/build-info.json']);
    await page.keyboard.press('Tab');
    await page.waitForFunction(() => document.querySelector('#playlink-web-controls').hasAttribute('data-open'));
    const [navBox,buildBox,backBox,canvasBox] = await Promise.all([
      nav.boundingBox(),nav.locator('#playlink-web-build').boundingBox(),
      nav.locator('#playlink-web-return').boundingBox(),page.locator('canvas').boundingBox()
    ]);
    assert.ok(buildBox.y >= backBox.y + backBox.height, 'Build time stays below the return button');
    assert.ok(navBox.x >= 0 && navBox.x + navBox.width <= 360, 'Return panel fits a compact viewport');
    assert.deepEqual(canvasBox, {x:0,y:0,width:360,height:640});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),360);
    if (process.env.PLAYLINK_BUILD_CAPTURE) await page.screenshot({path:process.env.PLAYLINK_BUILD_CAPTURE});
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'playlink-web-return');
    await page.keyboard.press('Enter');
    await page.waitForURL(origin + '/PlayLink/');
  } finally { await context.close(); }
});

test('missing, invalid or unrelated build metadata never substitutes download, client or current time', async () => {
  const valid = {schemaVersion:1,gameId:'emberwake',builtAt:'2026-12-06T14:18:43Z'};
  const cases = [
    {status:404}, {networkError:true}, {raw:'{broken'},
    {body:{...valid,gameId:'another-game'}}, {body:{...valid,schemaVersion:2}},
    {body:{...valid,builtAt:'2026-02-30T14:18:43Z'}},
    {body:{...valid,builtAt:'2026-12-06T14:18:43'}},
    {body:{...valid,builtAt:'2026-12-06T14:18:43.000Z'}},
    {body:{...valid,builtAt:'2026-12-06T14:18:43+00:00'}},
    {body:{...valid,builtAt:'0000-12-06T14:18:43Z'}},
    {body:{...valid,builtAt:'<img src=x onerror=alert(1)>'}},
    {body:{schemaVersion:1,gameId:'emberwake',downloadedAt:valid.builtAt,clientBuiltAt:valid.builtAt}}
  ];
  for (const metadata of cases) {
    const {page,context,metadataRequests} = await pageAt(undefined,false,metadata);
    try {
      await page.waitForLoadState('networkidle');
      assert.equal(await page.locator('#playlink-web-build').textContent(), '构建时间：未提供');
      assert.equal(await page.locator('#playlink-web-build time, #playlink-web-build img').count(), 0);
      assert.equal(metadataRequests.length, 1);
    } finally { await context.close(); }
  }
});
