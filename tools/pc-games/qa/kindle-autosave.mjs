// Actual packaged UI, normal keyboard movement and real localStorage.
// Playwright's clock advances the 30-second scheduler; this is not a performance benchmark.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '../../../desktop/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const origin='https://playlink-kindle.test',output=process.env.QA_OUTPUT||'/tmp/playlink-kindle-autosave';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:.5}),errors=[],checks=[];
page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
await page.route(origin+'/**',async route=>{
 const relative=new URL(route.request().url()).pathname.slice(1),file=resolve(root,'game-library/web',relative);
 if(!file.startsWith(resolve(root,'game-library/web')+'/'))return route.fulfill({status:403});
 try{return route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[extname(file)]||'application/octet-stream'});}catch{return route.fulfill({status:404});}
});
await page.addInitScript(()=>{
 window.saveEvents=[];
 addEventListener('playlink:save-status',e=>saveEvents.push({...e.detail,at:performance.now()}));
});
const snapshot=()=>page.evaluate(()=>({seed:KINDLE.seed,position:[...KINDLE.player.pos],beacons:KINDLE.beacons.map(b=>({kindled:b.kindled,seen:b.seen})),qa:JoystickGameQA.snapshot()}));
const savedRecord=()=>page.evaluate(()=>PlayLinkGamepad.readSave('kindle','exploration'));
let titleVisits = 0;
const clockEpoch = new Date('2026-12-06T00:00:00Z');
const readyTitle=async()=>{
 await page.waitForFunction(()=>window.JoystickGameQA?.snapshot().stage==='menu');
 // Pause frame production before input: software WebGL can otherwise starve
 // locator actionability checks even though the native button is ready.
 // The context clock replays its timeline on navigation. Advance absolute
 // targets monotonically so reloading cannot request a pause in the past.
 await page.clock.pauseAt(new Date(clockEpoch.getTime() + (++titleVisits) * 86400000));
 await page.clock.fastForward(60000);
};
try{
 await page.clock.install({time:clockEpoch});
 console.log('Loading Kindle');await page.goto(origin+'/kindle/tv.html?lang=en',{waitUntil:'domcontentloaded'});
 await readyTitle();console.log('Original title ready; scheduler paused.');
 assert.equal(await savedRecord(),null);
 assert.equal(await page.evaluate(()=>saveEvents.length),0);
 checks.push('title and initialized planet never overwrite a save before play');
 await page.locator('#go').click({force:true});await page.clock.runFor(17);
 await page.waitForFunction(()=>JoystickGameQA.snapshot().stage==='playing');
 console.log('Started exploration through original title button.');
 const start=await snapshot();await page.keyboard.down('w');await page.clock.runFor(34);await page.keyboard.up('w');
 const moved=await snapshot();
 assert.ok(Math.hypot(...moved.position.map((x,i)=>x-start.position[i]))>0,'ordinary keyboard gameplay moves the player');
 await page.clock.fastForward(29000);assert.equal(await savedRecord(),null,'no autosave before30s');
 await page.clock.fastForward(1000);await page.waitForFunction(()=>saveEvents.some(e=>e.status==='saved'));
 console.log('Committed real exploration autosave.');const saved=await savedRecord();
 assert.ok(saved.player.distance>0,'gameplay movement is serialized');
 assert.deepEqual((await page.evaluate(()=>saveEvents.map(e=>e.status))),['saving','saved']);
 checks.push('30-second timer saves the real exploration position and beacon progress');
 await page.screenshot({path:resolve(output,'saved.png')});
 await page.clock.resume();await page.reload({waitUntil:'domcontentloaded'});await readyTitle();console.log('Reopened title ready with the original save.');
 assert.equal(await page.locator('#go').textContent(),'继续探索');
 assert.deepEqual(await savedRecord(),saved,'waiting at the reopened title keeps the existing save');
 await page.locator('#go').click({force:true});await page.clock.runFor(17);
 await page.waitForFunction(()=>JoystickGameQA.snapshot().paused);
 const restored=await snapshot();assert.equal(restored.seed,saved.seed);assert.deepEqual(restored.position,saved.player.pos);assert.equal(restored.qa.gameplay.time,saved.time);
 assert.deepEqual(restored.beacons,saved.beacons);
 checks.push('Continue restores the same planet, position, clock and beacons, initially paused');
 console.log('Restored exploration verified.');await page.screenshot({path:resolve(output,'restored.png')});
 assert.deepEqual(errors,[]);
 const report={passed:true,physicalControllerTested:false,storage:'real browser localStorage preserved across reload',scheduler:'accelerated30-second clock; normal UI/keyboard gameplay',checks,saved,restored,errors};
 await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,output,checks}));
}catch(error){
 console.error('Kindle browser failure',await page.evaluate(()=>({qa:window.JoystickGameQA?.snapshot(),events:window.saveEvents,body:document.body.innerText.slice(0,600)})).catch(()=>null),errors);
 await page.screenshot({path:resolve(output,'failure.png')}).catch(()=>{});throw error;
}finally{await browser.close();}
