// Real packaged Long Wind checkpoint regression using a simulated standard pad.
import assert from 'node:assert/strict';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../desktop/node_modules/playwright/index.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const origin = 'https://playlink-long-wind.test';
const output = process.env.QA_OUTPUT || '/tmp/playlink-long-wind-checkpoint';
const shared = {'playlink-gamepad.js':'playlink-joystick/playlink-gamepad.js',
  'web-host.js':'tools/pc-games/web-host.js','web-host.css':'tools/pc-games/web-host.css',
  'pc-bridge.js':'tools/pc-games/pc-bridge.js'};
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json','.wasm':'application/wasm',
  '.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page = await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:.5});
page.setDefaultTimeout(90000);
const errors = [], warnings = [];
page.on('console', message=>{if(message.type()==='error')warnings.push(message.text());});
page.on('pageerror', error => errors.push(error.message));
await page.route('**/*', async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const relative = decodeURIComponent(url.pathname).replace(/^\/games\//,'');
  const file = resolve(root, shared[relative] || 'game-library/web/' + relative);
  if (!file.startsWith(root)) return route.fulfill({status:403,body:''});
  try { return route.fulfill({body:await readFile(file),contentType:mime[extname(file)] || 'application/octet-stream'}); }
  catch { warnings.push('Missing asset: ' + url.pathname); return route.fulfill({status:404,body:''}); }
});
await page.addInitScript(() => {
  const nativeFrame=requestAnimationFrame.bind(window), pending=new Map();let sequence=0;
  window.requestAnimationFrame=callback=>{pending.set(++sequence,callback);return sequence;};
  window.cancelAnimationFrame=id=>pending.delete(id);
  window.__qaRenderFrame=()=>new Promise(resolve=>nativeFrame(now=>{const callbacks=[...pending.values()];pending.clear();for(const callback of callbacks)callback(now);resolve(callbacks.length);}));
  localStorage.setItem('wx.quality','low');
  window.__qaTimers=[];window.__qaSaves=[];
  const nativeSetTimeout=window.setTimeout.bind(window);
  window.setTimeout=(fn,delay,...args)=>{if(delay===30000)__qaTimers.push(()=>fn(...args));return nativeSetTimeout(fn,delay,...args)};
  addEventListener('playlink:save-status',event=>__qaSaves.push(event.detail));
  window.testPad = {index:0,id:'Simulated Hello Kitty USB',connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});
});

const report = {physicalControllerTested:false, syntheticIntervalTrigger:true, animationFrames:'stepped native RAF', errors, warnings};
await mkdir(output,{recursive:true});
const record=async stage=>{report.stage=stage;await writeFile(resolve(output,'evidence.json'),JSON.stringify(report,null,2));console.log(stage);};
const frame=()=>page.evaluate(()=>__qaRenderFrame());
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:100,timeout:180000});
try {
  await record('Booting actual entry');
  await page.goto(origin+'/games/long-wind/tv.html',{waitUntil:'domcontentloaded',timeout:180000});
  await wait(()=>window.__full?.game.state==='title');
  await record('Rendering title frame');
  await frame();
  await frame();
  await record('Starting through ordinary Enter');
  await page.keyboard.press('Enter');
  await frame();
  await wait(()=>__full.game.state==='playing');
  await page.evaluate(()=>__qaTimers.shift()());
  await wait(()=>__qaSaves.some(event=>event.status==='saved'));
  await record('Saved actual wave checkpoint');
  report.saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wx.checkpoint.v1')));
  await page.reload({waitUntil:'domcontentloaded',timeout:180000});
  await wait(()=>window.__full?.game.state==='title');
  await frame();
  await page.locator('#long-wind-checkpoint').waitFor({state:'visible',timeout:180000});
  await record('Showing native title Continue');
  await mkdir(output,{recursive:true});
  await page.screenshot({path:resolve(output,'continue-menu.png'),timeout:60000});
  // Keyboard can choose New; a fresh controller direction chooses Continue.
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#long-wind-checkpoint button').nth(1).getAttribute('data-selected'),'true');
  await page.evaluate(()=>{testPad.buttons[14]={pressed:true,value:1};});
  await frame();
  await wait(()=>document.querySelector('#long-wind-checkpoint button').dataset.selected==='true');
  await page.evaluate(()=>{testPad.buttons[14]={pressed:false,value:0};});
  await frame();
  await page.evaluate(()=>{testPad.buttons[0]={pressed:true,value:1};});
  await frame();
  await wait(()=>__full.game.state==='paused');
  await record('Restored through controller Continue');
  report.restored=await page.evaluate(()=>({state:__full.game.state,wave:__full.game.director.nextWave,events:__qaSaves.map(event=>event.status)}));
  assert.equal(report.restored.wave,report.saved.wave);
  assert.ok(report.restored.events.includes('loaded'));
  await page.screenshot({path:resolve(output,'continued-paused.png'),timeout:60000});
  assert.deepEqual(errors,[]);
  report.passed=true;
} catch(error) {
  report.passed=false;report.error=error.message;
  report.state=await page.evaluate(()=>({game:window.__full?.game.state,director:window.__full?.game.director.state,ready:window.__ready,load:document.querySelector('#loadLabel')?.textContent,stats:window.__app?.stats()})).catch(()=>null);
  process.exitCode=1;
} finally {
  await mkdir(output,{recursive:true});
  await writeFile(resolve(output,'evidence.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));await browser.close();
}
