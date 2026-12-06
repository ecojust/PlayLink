// Actual TV shell entry with browser-simulated native transport and standard pad.
// Covers navigation/UI only; it does not claim physical TV/controller validation.
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {installNativeFixture, gameOrigin} from './native-fixture.mjs';

const assets = new URL('../app/src/main/assets/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('catalog.json', assets), 'utf8'));
const output = process.env.TV_QA_OUTPUT || (process.env.MOBILE_QA_OUTPUT ? `${process.env.MOBILE_QA_OUTPUT}/tv` : '/workspace/scratch/tv-qa');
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
const page = await browser.newPage({viewport:{width:960,height:540}});
page.setDefaultTimeout(8000);
const checks = [], errors = [];
page.on('pageerror', error => errors.push(error.message));
const active = () => page.evaluate(() => ({id:document.activeElement.id, game:document.activeElement.dataset.game, category:document.activeElement.dataset.category}));
const remote = key => page.evaluate(key => PlayLinkMobile.remoteKey({key,repeat:false}),key);
async function pulse(index) {
  await page.evaluate(index => window.tvPad.buttons[index] = {pressed:true,value:1}, index);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.evaluate(index => window.tvPad.buttons[index] = {pressed:false,value:0}, index);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
try {
  await installNativeFixture(page, catalog);
  await page.addInitScript(() => {
    if (top !== window) return;
    window.tvPad = {connected:true,index:0,id:'Simulated TV standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.tvPadConnected ? [window.tvPad] : []});
  });
  await page.route('https://ecojust.github.io/PlayLink/games/**', async route => {
    const suffix = new URL(route.request().url()).pathname.split('/games/')[1];
    try { await route.fulfill({contentType:'image/png',body:await readFile(new URL(`../../game-library/web/${suffix}`,import.meta.url))}); }
    catch { await route.fulfill({status:204,body:''}); }
  });
  await page.route(`${gameOrigin}/**`, route => route.fulfill({contentType:'text/html',body:`<!doctype html><html><body style="background:#101827;color:white"><h1>输入传输测试场景</h1><p>此场景只验证焦点与输入，不是实际游戏验收。</p><script>
    window.keys=[];window.states=[];addEventListener('keydown',e=>keys.push(e.key));
    addEventListener('message',e=>{if(e.data?.type==='puretv:controller-state')states.push(e.data.state)});
    parent.postMessage({type:'puretv:game-ready'},'*');
  </script></body></html>`}));
  await page.goto(`http://localhost:${server.address().port}/index.html?tv=1`);
  await page.waitForFunction(() => document.querySelectorAll('.game-card').length>0);
  assert.equal((await active()).id,'stick-settings-open');
  assert.match(await page.locator('.platform').innerText(),/TV/);
  assert.doesNotMatch(await page.locator('#library-controller-status').innerText(),/屏幕手柄可用/);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('[data-stick=move]').inputValue(),'1.05');
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#stick-settings',{state:'detached'});
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('playlink.stick-sensitivity.v1'))).move,1.05);
  checks.push('TV keyboard D-pad opens, adjusts and saves settings without pointer input');

  await remote('Enter'); await remote('ArrowRight');
  assert.equal(await page.locator('[data-stick=move]').inputValue(),'1.1');
  assert.equal(await page.evaluate(()=>PlayLinkMobile.back()),true);
  await page.waitForSelector('#stick-settings',{state:'detached'});
  assert.equal((await active()).id,'stick-settings-open');
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('playlink.stick-sensitivity.v1'))).move,1.05);
  checks.push('native remoteKey and Back cancel settings and restore visible focus');
  await remote('ArrowRight');
  assert.equal((await active()).id,'search');
  await remote('Enter');
  assert.equal(await page.evaluate(()=>NativeFixture.commands.at(-1).op),'keyboard');
  await page.evaluate(()=>NativeFixture.emit({type:'search',query:'Tetris'}));
  assert.equal(await page.locator('.game-card').count(),1);
  assert.equal((await active()).game,'tetris');
  assert.equal(await page.locator('#search').inputValue(),'Tetris');
  await page.evaluate(()=>NativeFixture.emit({type:'search',query:'no-such-game-fixture'}));
  assert.equal(await page.locator('.game-card').count(),0);
  assert.equal(await page.locator('#no-results').isVisible(),true);
  assert.equal((await active()).id,'search');
  // A native dialog can lose the WebView's DOM focus. Dismiss explicitly restores it.
  await remote('Enter');
  await page.evaluate(()=>{PlayLinkMobile.pause();document.activeElement.blur();PlayLinkMobile.resume()});
  assert.equal((await active()).id,'');
  await page.evaluate(()=>NativeFixture.emit({type:'search-cancel'}));
  assert.equal((await active()).id,'search');
  assert.equal(await page.locator('#search').inputValue(),'no-such-game-fixture');
  await remote('ArrowLeft');
  assert.equal((await active()).id,'stick-settings-open');
  await page.evaluate(()=>NativeFixture.emit({type:'search',query:''}));
  assert.equal(await page.locator('.game-card').count(),61);
  await page.locator('#stick-settings-open').focus();
  checks.push('native search submissions focus matches; cancelling after DOM focus loss restores search and preserves the prior filter');

  await page.evaluate(()=>{window.tvPadConnected=true});
  await page.waitForTimeout(80);
  await pulse(9);
  await page.waitForSelector('#stick-settings[open]');
  await pulse(13); await pulse(15);
  assert.equal(await page.locator('[data-stick=aim]').inputValue(),'1.05');
  await pulse(13); await pulse(13); await pulse(0);
  await page.waitForSelector('#stick-settings',{state:'detached'});
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('playlink.stick-sensitivity.v1'))).aim,1.05);
  checks.push('standard gamepad START, D-pad and A operate sensitivity settings');

  // Reach the category row using only remote movement, and keep focus on rebuild.
  await remote('ArrowDown');
  assert.equal((await active()).category,'');
  await remote('ArrowRight');
  const category=(await active()).category; assert.ok(category);
  await remote('Enter');
  assert.equal((await active()).category,category);
  assert.equal(await page.locator('#categories [aria-pressed=true]').getAttribute('data-category'),category);
  await remote('ArrowDown');
  if (!(await active()).game) await remote('ArrowDown');
  assert.ok((await active()).game);
  checks.push('remote filters categories and reaches cards while preserving focus after render');

  // Pending/error screens must remain navigable before the game owns input.
  await page.evaluate(()=>NativeFixture.autoPrepare=false);
  const selected=(await active()).game;
  await remote('Enter');
  assert.equal((await active()).id,'cancel-loading');
  assert.equal(await page.title(),'PlayLink · loading');
  assert.equal(await page.locator('#touch-controls').isVisible(),false);
  await pulse(1);
  await page.waitForFunction(()=>document.querySelector('#player').hidden);
  assert.equal((await active()).game,selected);
  assert.ok(await page.evaluate(()=>NativeFixture.commands.some(x=>x.op==='cancel')));
  checks.push('standard pad B cancels download and returns focus to selected card');

  await pulse(0);
  await page.waitForFunction(()=>!document.querySelector('#player').hidden);
  await page.evaluate(()=>{const request=NativeFixture.commands.filter(x=>x.op==='prepare').at(-1);NativeFixture.emit({type:'download-error',id:request.id,requestId:request.requestId,message:'测试下载失败'})});
  assert.equal((await active()).id,'retry-game');
  assert.equal(await page.title(),'PlayLink · error');
  await page.evaluate(()=>NativeFixture.autoPrepare=true);
  await remote('Enter');
  await page.waitForFunction(()=>document.querySelector('#loading').hidden&&document.querySelector('#game-error').hidden);
  assert.equal(await page.title(),'PlayLink · game');
  assert.equal(await page.locator('#touch-controls').isVisible(),false);
  assert.equal(await page.locator('#toggle-controls').isVisible(),false);
  const frame=page.frames().find(x=>x.url().startsWith(gameOrigin));
  assert.equal(new URL(frame.url()).searchParams.get('playlinkMoveSensitivity'),'1.05');
  await frame.waitForFunction(()=>states.length);
  await page.evaluate(()=>NativeFixture.emit({type:'search-cancel'}));
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'IFRAME');
  assert.equal(await frame.evaluate(()=>states.at(-1).players.some(p=>p.connected)),false);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  assert.deepEqual(await frame.evaluate(()=>keys),['ArrowRight','Enter']);
  await page.evaluate(()=>{window.tvPadConnected=false;dispatchEvent(new Event('gamepaddisconnected'))});
  assert.equal(await page.locator('#touch-controls').isVisible(),false);
  checks.push('retry starts focused game, preserves keyboard input, applies sensitivity and never enables TV touch overlay');
  assert.equal(await page.evaluate(()=>PlayLinkMobile.back()),true);
  assert.equal((await active()).game,selected);

  // Clear category through normal controls for full-catalog screenshots/navigation.
  await page.locator('#categories button').first().focus(); await page.keyboard.press('Enter');
  for(const [width,height] of [[960,540],[1280,720]]) {
    await page.setViewportSize({width,height});
    await page.locator('#stick-settings-open').focus();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`${output}/library-${width}.png`});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await remote('Enter');
    await page.screenshot({path:`${output}/settings-${width}.png`});
    assert.equal(await page.evaluate(()=>{const r=document.querySelector('#stick-settings').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}),true);
    await page.evaluate(()=>PlayLinkMobile.back());
    await page.waitForSelector('#stick-settings',{state:'detached'});
  }
  await page.locator('.game-card').first().focus();
  for(let i=0;i<24;i++)await remote('ArrowDown');
  const lastRow=await page.evaluate(()=>{const cards=[...document.querySelectorAll('.game-card')];return cards.slice(-4).includes(document.activeElement)});
  assert.equal(lastRow,true);
  const inView=await page.evaluate(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
  assert.equal(inView,true,JSON.stringify(await page.evaluate(()=>({rect:document.activeElement.getBoundingClientRect().toJSON(),height:innerHeight}))));
  checks.push('960x540 and 1280x720 layouts fit; remote reaches and scrolls to final catalog row');
  assert.deepEqual(errors,[]);
  const result={passed:true,physicalTvTested:false,physicalControllerTested:false,checks};
  await writeFile(`${output}/results.json`,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
} finally {await browser.close(); await new Promise(resolve=>server.close(resolve));}
