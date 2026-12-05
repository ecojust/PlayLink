// Simulates the native host protocol and GPU lifecycle, not physical devices.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const output = resolve(process.env.MINI4WD_QA_OUTPUT || 'reference/docs/guide/mini4wd-3d/reports');
const base = process.env.PLAYLINK_BASE_URL || 'http://127.0.0.1:8765';
await mkdir(output,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const context = await browser.newContext({viewport:{width:960,height:540},locale:'en-US'});
await context.addInitScript(()=>{
  window.__qaPads=[]; Object.defineProperty(navigator,'getGamepads',{value:()=>__qaPads});
  window.__qaHost={session:'qa-room',inputActive:true,players:[{id:1,controllerId:'qa-wifi-1',transport:'wifi',session:'one',connected:true,buttons:{},x:0,y:0}]};
  window.PureGameHost={snapshot:()=>JSON.stringify(__qaHost),getInfo:()=>JSON.stringify({url:'http://192.0.2.1:18608/?room=qa',addresses:['192.0.2.1'],wifiController:{port:63486},qr:'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect width="80" height="80" fill="white"/%3E%3C/svg%3E'}),publish(){},exit(){}};
});
const page=await context.newPage();page.setDefaultTimeout(45000);
const errors=[],results=[];page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>__mini4wd);
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000});
const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const button=(key,pressed)=>page.evaluate(({key,pressed})=>{__qaHost.players[0].buttons[key]=pressed;},{key,pressed});
const tap=async key=>{await button(key,true);await frames();await button(key,false);await frames();};
async function check(name,fn){try{const detail=await fn();results.push({name,passed:true,detail});console.log('PASS',name);}catch(e){results.push({name,passed:false,error:e.message});await page.screenshot({path:resolve(output,'host-failure.png')});throw e;}finally{await writeFile(resolve(output,'host-browser.json'),JSON.stringify({tests:results,errors,physicalTvTested:false,physicalPhoneTested:false,physicalControllerTested:false,qrScanned:false},null,2)+'\n');}}
try{
 await check('Android entry accepts native room info and nondefault Wi-Fi port',async()=>{
  await page.goto(`${base}/mini4wd-3d/android-entry.html?lang=en`);await wait(()=>window.__mini4wd&&__mini4wd.players[0].device);
  assert.match(await page.locator('#room').innerText(),/63486/);assert.match(await page.locator('#room').innerText(),/qa-wifi-1/);
  assert.equal(await page.locator('#room img').count(),1);
  // Versus respawns normally; a legitimate co-op defeat must not race the GPU lifecycle test.
  await page.selectOption('#mode','versus');return {roomUIOnly:true,qrFixtureIsNotScannable:true};
 });
 await check('Wi-Fi host snapshots start and drive through the real shared SDK',async()=>{
  await tap('START');await wait(()=>__mini4wd.screen==='play');assert.equal(await page.locator('#room').isVisible(),false);
  const z=(await state()).world.cars[0].z;await button('DOWN',true);await button('A',true);
  await wait(z=>__mini4wd.world.cars[0].z>z+5,z);await button('DOWN',false);await button('A',false);
  return (await state()).inputs;
 });
 await check('Native system suspend clears input and explicit continue is required',async()=>{
  await button('A',true);await frames();await page.evaluate(()=>PureGame.suspend(true));await wait(()=>__mini4wd.screen==='pause');
  assert.equal((await state()).inputs[0].gas,false);const time=(await state()).world.time;
  await page.evaluate(()=>PureGame.suspend(false));await frames();assert.equal((await state()).world.time,time);
  await button('A',false);await tap('START');await wait(()=>__mini4wd.screen==='play');
 });
 await check('Host transport change to phone cancels old inputs and updates identity',async()=>{
  await page.evaluate(()=>{__qaHost.players[0]={id:1,controllerId:'qa-phone-1',transport:'phone',session:'two',connected:true,buttons:{},x:0,y:0};});
  await wait(()=>__mini4wd.screen==='pause'&&__mini4wd.players[0].device?.transport==='phone');
  assert.match(await page.locator('#connection-status').innerText(),/手机/);await tap('START');await wait(()=>__mini4wd.screen==='play');
  const x=(await state()).world.cars[0].x;await button('RIGHT',true);await button('A',true);await wait(x=>__mini4wd.world.cars[0].x>x+4,x);
  await button('RIGHT',false);await button('A',false);
 });
 await check('Network callback pauses and refreshes room address',async()=>{
  await page.evaluate(()=>PureGame.networkChanged({url:'http://192.0.2.2:18608/?room=next',addresses:['192.0.2.2'],wifiController:{port:63487}}));
  await wait(()=>__mini4wd.screen==='pause');assert.match(await page.locator('#room').innerText(),/192\.0\.2\.2:63487/);
  await tap('START');await wait(()=>__mini4wd.screen==='play');
 });
 await check('GPU context loss pauses and restoration does not auto-resume',async()=>{
  await page.evaluate(()=>{window.__qaLoss=document.querySelector('#canvas-1').getContext('webgl2').getExtension('WEBGL_lose_context');__qaLoss.loseContext();});
  await wait(()=>__mini4wd.contextLost[0]&&__mini4wd.screen==='pause');assert.equal(await page.locator('#start-button').isDisabled(),true);
  const time=(await state()).world.time;await frames();assert.equal((await state()).world.time,time);
  await page.evaluate(()=>__qaLoss.restoreContext());await wait(()=>!__mini4wd.contextLost[0]);await frames();assert.equal((await state()).screen,'pause');
  await tap('START');await wait(()=>__mini4wd.screen==='play');assert.equal((await state()).renderError,'');await page.screenshot({path:resolve(output,'host-restored-960.png')});
 });
 await check('A USB START forwarded by both native host and Gamepad API acts once',async()=>{
  await page.evaluate(()=>{__qaHost.players=[];__qaPads=[{id:'QA USB',index:0,connected:true,mapping:'standard',timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))}];});
  await wait(()=>__mini4wd.players[0].device?.transport==='gamepad');await wait(()=>__mini4wd.screen==='pause');
  const usb=async pressed=>{await page.evaluate(pressed=>{__qaPads[0].buttons[9]={pressed,touched:pressed,value:pressed?1:0};PureGame.key('Start',pressed);},pressed);await frames();};
  await usb(true);assert.equal((await state()).screen,'play');await usb(false);
  await usb(true);assert.equal((await state()).screen,'pause');await usb(false);
 });
 await check('Host checks produce no JavaScript failures' ,async()=>assert.deepEqual(errors,[]));
}finally{await context.close();await browser.close();}
