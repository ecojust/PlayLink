// Real packaged OpenAero menu/flight regression using a simulated standard pad.
import assert from 'node:assert/strict';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../desktop/node_modules/playwright/index.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const origin = 'https://playlink-openaero.test';
const output = process.env.QA_OUTPUT || '/tmp/playlink-openaero-menu';
const shared = {'playlink-gamepad.js':'playlink-joystick/playlink-gamepad.js',
  'web-host.js':'tools/pc-games/web-host.js','web-host.css':'tools/pc-games/web-host.css',
  'pc-bridge.js':'tools/pc-games/pc-bridge.js'};
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json','.wasm':'application/wasm',
  '.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page = await browser.newPage({viewport:{width:1280,height:720}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.route('**/*', async route => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const relative = decodeURIComponent(url.pathname).replace(/^\/games\//,'');
  const file = resolve(root, shared[relative] || 'game-library/web/' + relative);
  if (!file.startsWith(root)) return route.fulfill({status:403,body:''});
  try { return route.fulfill({body:await readFile(file),contentType:mime[extname(file)] || 'application/octet-stream'}); }
  catch { return route.fulfill({status:404,body:''}); }
});
await page.addInitScript(() => {
  window.testPad = {index:0,id:'Simulated Hello Kitty USB',connected:true,mapping:'standard',
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});
});
const press = (index,down) => page.evaluate(({index,down}) => {
  testPad.buttons[index]={pressed:down,value:Number(down)};
}, {index,down});
try {
  await page.goto(origin + '/games/openaero-dfw/tv.html', {waitUntil:'load',timeout:60000});
  await page.waitForFunction(() => window.JoystickGameQA?.snapshot().frames > 3, null, {timeout:60000});
  assert.equal(await page.evaluate(() => JoystickGameQA.snapshot().stage),'menu');
  await press(13,true);
  await page.waitForFunction(() => document.querySelector('#onboardingModal').contains(document.activeElement));
  await press(13,false);
  const before = await page.evaluate(() => JoystickGameQA.snapshot());
  await press(9,true);
  await page.waitForFunction(() => JoystickGameQA.snapshot().stage==='playing');
  const afterStart = await page.evaluate(() => JoystickGameQA.snapshot());
  assert.equal(afterStart.paused,false,'Menu START does not also pause flight');
  assert.equal(afterStart.gameplay.flapsIndex,before.gameplay.flapsIndex,'Menu navigation does not operate flaps');
  await press(9,false);
  await page.evaluate(() => {testPad.axes[0]=.65;});
  await page.waitForFunction(() => JoystickGameQA.snapshot().gameplay.rollInput > .3);
  const analog = await page.evaluate(() => JoystickGameQA.snapshot());
  await press(0,true);
  await page.waitForFunction(previous => JoystickGameQA.snapshot().gameplay.flapsIndex!==previous, analog.gameplay.flapsIndex);
  await press(0,false);
  const afterFlaps = await page.evaluate(() => JoystickGameQA.snapshot());
  await mkdir(output,{recursive:true});
  await page.screenshot({path:resolve(output,'flight.png')});
  assert.deepEqual(errors,[]);
  await writeFile(resolve(output,'evidence.json'),JSON.stringify({physicalControllerTested:false,
    before,afterStart,analog,afterFlaps,errors},null,2)+'\n');
  console.log('PASS packaged OpenAero: physical menu navigation, START, analog roll, native flaps');
} catch (error) {
  await mkdir(output,{recursive:true});
  await page.screenshot({path:resolve(output,'failure.png')});
  await writeFile(resolve(output,'failure.json'),JSON.stringify({errors,message:error.message},null,2)+'\n');
  throw error;
} finally { await browser.close(); }
