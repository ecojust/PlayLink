// Browser integration of production TV navigation and original Input; no simulated driving model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const fixture=`<!doctype html><html><body><section id="title"><button id="first">First</button><button id="race">Race</button></section><section id="modal" hidden><button id="p-res">Resume</button></section><section id="hub"></section><section id="results"></section><script src="/playlink-joystick/playlink-gamepad.js"></script><script type="module">
import {Input} from '/game-library/web/dirt-crown/js/input.js';
import {installDirtTV} from '/game-library/web/dirt-crown/js/tv.js';
const app={mode:'title',paused:false,settings:{quality:2,camera:0}}, input=new Input();
const modal=document.getElementById('modal');
const UI={modalOpen:()=>!modal.hidden,storyActive:()=>false,closeModal:()=>{modal.hidden=true;},hubMenu(){}};
function pause(){app.paused=true;modal.hidden=false;}
input.on(action=>{if(action==='pause')pause();});
document.getElementById('race').onclick=()=>{queueMicrotask(()=>{app.mode='race';document.getElementById('title').hidden=true;});};
document.getElementById('p-res').onclick=()=>{app.paused=false;modal.hidden=true;};
const tv=installDirtTV({app,input,UI,pause,renderer:{capabilities:{isWebGL2:true}},unlock(){},setLifecyclePaused(){}});
window.step=()=>{tv.tick();if(app.mode==='race')input.poll(1/60);return {mode:app.mode,paused:app.paused,controls:{...input.ctl},focus:JoystickGameQA.snapshot().gameplay.focusId};};
window.step();
</script></body></html>`;

test('physical stick menus and START integrate with original analog driving without replaying menu A',async()=>{
 const server=createServer(async(req,res)=>{try{if(req.url==='/fixture'){res.setHeader('content-type','text/html');res.end(fixture);return;}
 const path=resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!path.startsWith(root))throw Error();
 res.setHeader('content-type',extname(path)==='.js'?'text/javascript':'text/plain');res.end(await readFile(path));}catch{res.writeHead(404).end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{window.pad={id:'Hello Kitty test',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad],configurable:true});});
 await page.goto(`http://127.0.0.1:${server.address().port}/fixture`);
 await page.waitForFunction(()=>!!window.step);
 assert.equal((await page.evaluate(()=>step())).focus,'first');
 assert.equal((await page.evaluate(()=>{pad.axes[1]=.8;return step();})).focus,'race');
 assert.equal((await page.evaluate(()=>step())).focus,'race');
 await page.evaluate(()=>{pad.axes[1]=0;step();});
 // The real game fades into a race later; original Input is not polled during title/hub frames.
 const entered=await page.evaluate(async()=>{pad.buttons[0]={pressed:true,value:1};step();await Promise.resolve();return step();});
 assert.equal(entered.mode,'race');
 assert.equal(entered.controls.drift,false,'Menu A must not become drift in the newly entered race');
 assert.equal((await page.evaluate(()=>step())).controls.drift,false,'held menu A remains blocked until release');
 await page.evaluate(()=>{pad.buttons[0]={pressed:false,value:0};step();});
 const analog=await page.evaluate(()=>{pad.axes[0]=.37;pad.buttons[7]={pressed:true,value:.63};pad.buttons[6]={pressed:true,value:.42};return step();});
 assert.equal(analog.controls.steer,.37);assert.equal(analog.controls.throttle,.63);assert.equal(analog.controls.brake,.42);
 assert.equal((await page.evaluate(()=>{pad.buttons[0]={pressed:true,value:1};return step();})).controls.drift,true);
 await page.evaluate(()=>{pad.buttons[0]={pressed:false,value:0};step();});
 assert.equal((await page.evaluate(()=>{pad.buttons[9]={pressed:true,value:1};return step();})).paused,true);
 assert.equal((await page.evaluate(()=>step())).paused,true,'held START must not immediately resume');
 await page.evaluate(()=>{pad.buttons[9]={pressed:false,value:0};step();});
 assert.equal((await page.evaluate(()=>{pad.buttons[9]={pressed:true,value:1};return step();})).paused,false);
 assert.equal((await page.evaluate(()=>step())).paused,false,'resume START must not pause again on the next frame');
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});
