// Actual packaged shooters + simulated standard gamepad. Software input regression,
// not a rendering/performance or physical hardware test.
import {chromium} from '../../../desktop/node_modules/playwright/index.mjs';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve, extname} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root = resolve('game-library/web'), origin = 'https://playlink-input.test';
const results = [];
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try {
 for (const id of process.env.GAME_ID ? [process.env.GAME_ID] : ['cf-transport-ship','clawd-pop','operation-ironhold','gogh-strike']) {
  const page = await browser.newPage({viewport:{width:960,height:540}});
  const loadedCode = {};
  const errors = []; page.on('pageerror', err => errors.push(err.message));
  page.on('console', message => { if(message.type()==='error') console.log(id, message.text().slice(0,1000)); });
  await page.addInitScript(() => {
    window.testPad = {id:'Analog test',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[testPad]});
    // Keep the game/input loop intact; omit expensive GPU draws for input-only checks.
    for (const Type of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!Type) continue;
      for (const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','blitFramebuffer']) Type.prototype[key] = function() {};
    }
  });
  await page.route('**/*',async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = resolve(root,'.'+decodeURIComponent(url.pathname));
    if (!path.startsWith(root+'/')) return route.fulfill({status:403,body:''});
    try { const body=await readFile(path);
      if (['.html','.js'].includes(extname(path))) loadedCode[url.pathname]=createHash('sha256').update(body).digest('hex');
      await route.fulfill({body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[extname(path)] || 'application/octet-stream'}); }
    catch { await route.fulfill({status:404,body:''}); }
  });
  const wait = async fn => {for(let i=0;i<240;i++){if(await page.evaluate(fn)) return; const fatal=await page.evaluate(()=>document.querySelector('#fatal-error:not([hidden])')?.innerText); if(fatal) throw Error(fatal); await page.waitForTimeout(250);} throw Error('Timeout: '+await page.evaluate(()=>JSON.stringify(window.JoystickGameQA?.snapshot())));};
  const state = () => page.evaluate(()=>{const s=window.JoystickGameQA.snapshot();return {...s, gameplay:s.gameplay || s.player};});
  const press = async index => {await page.evaluate(i=>{testPad.buttons[i]={pressed:true,value:1};},index);await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await page.evaluate(i=>{testPad.buttons[i]={pressed:false,value:0};},index);await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));};
  try {
    await page.goto(`${origin}/${id}/tv.html?playlinkAimSensitivity=.5`,{waitUntil:'domcontentloaded'});
    await wait(()=>window.JoystickGameQA?.snapshot().stage === 'menu');
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await press(9);
    await wait(()=>window.JoystickGameQA?.snapshot().stage === 'playing');
    if (id === 'gogh-strike') await wait(()=>window.JoystickGameQA?.snapshot().gameplay.ready);
    const before = await state();
    await page.evaluate(()=>{testPad.axes[2]=.6;});
    await page.waitForTimeout(800);
    const after = await state();
    assert.notEqual(after.gameplay.yaw, before.gameplay.yaw, 'Right stick changes actual player yaw');
    const axes = await page.evaluate(()=>Array.from(PlayLinkGamepad.getGamepads()[0].axes));
    assert.equal(axes[2], .36, 'Sensitivity reaches actual packaged game');
    await page.evaluate(()=>{testPad.axes[2]=0;});
    await press(9);
    await wait(()=>window.JoystickGameQA?.snapshot().paused === true);
    await press(9);
    await wait(()=>window.JoystickGameQA?.snapshot().stage === 'playing');
    const pos = (await state()).gameplay.position;
    await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.up('KeyW');
    assert.notDeepEqual((await state()).gameplay.position, pos, 'Keyboard movement still works with connected idle pad');
    await page.evaluate(()=>{testPad.connected=false;});
    await page.waitForTimeout(250);
    assert.equal(errors.length,0,errors.join('\n'));
    results.push({id,status:'passed',loadedCode,checks:['start with controller','scaled right-stick yaw','pause/resume with controller','keyboard movement with idle controller','disconnect'],physicalHardware:false,renderingTested:false});
    console.log('PASS',id);
  } catch(error) {results.push({id,status:'failed',error:String(error),errors});console.error(id,error);}
  await page.close();
 }
} finally {await browser.close();await writeFile('/tmp/playlink-stick-aim.json',JSON.stringify(results,null,2));}
assert.ok(results.every(r=>r.status==='passed'),JSON.stringify(results));
