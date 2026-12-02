// Read-only observer is appended to game.js solely for assertions/navigation.
// No model state is assigned; all gameplay is driven by normal keyboard / SDK input.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8765/harbor-kitchen/';
const output=process.env.OUTPUT||'/workspace/scratch/harbor-qa/gameplay-evidence';
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720},locale:'en-US'});
 const errors=[];
 async function open(entry,pads=false){
  const page=await context.newPage();page.on('pageerror',e=>{errors.push(String(e));console.error('PAGEERROR',String(e))});
  await page.route('**/harbor-kitchen/game.js',async route=>{
   const response=await route.fetch();const body=await response.text();
   await route.fulfill({response,body:body+'\nObject.defineProperty(window,"__qa",{get(){return {state:JSON.parse(JSON.stringify(state)),mode,solo,seat}}}); window.__qaFrames=[]; requestAnimationFrame(function sample(t){window.__qaFrames.push(t);if(window.__qaFrames.length>120)window.__qaFrames.shift();requestAnimationFrame(sample)});\n'});
  });
  if(pads)await page.addInitScript(()=>{
   window.qaPads=[0,1].map(index=>({id:'QA standard '+index,index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),timestamp:0}));
   Object.defineProperty(navigator,'getGamepads',{value:()=>window.qaPads});
  });
  await page.goto(base+entry+'?lang=en',{waitUntil:'networkidle'});await page.waitForFunction(()=>!!window.__qa,null,{timeout:60000}).catch(e=>{throw Error(e.message+'\nPage errors: '+errors.join('\n'))});return page;
 }
 const page=await open('tv.html');await page.locator('#duo').click();await page.screenshot({path:path.join(output,'start-3d.png')});console.log('Started real game');console.log('Frames',await page.evaluate(()=>window.__qaFrames));
 const cdp=await context.newCDPSession(page);
 const proto=await cdp.send('Runtime.evaluate',{expression: "import('./vendor/three.module.js').then(m=>m.WebGLRenderer.prototype)",awaitPromise:true});
 const objects=await cdp.send('Runtime.queryObjects',{prototypeObjectId:proto.result.objectId});
 const gpu=await cdp.send('Runtime.callFunctionOn',{objectId:objects.objects.objectId,functionDeclaration:'function(){return this.map(r=>({render:r.info.render,memory:r.info.memory,programs:r.info.programs.length,width:r.domElement.width,height:r.domElement.height}))}',returnByValue:true});
 console.log('GPU',JSON.stringify(gpu.result.value));await cdp.detach();
 const state=()=>page.evaluate(()=>window.__qa.state);
 async function move(axis,destination){
  const p=(await state()).chefs[0],delta=destination-p[axis];if(Math.abs(delta)<.12)return;
  const key=axis==='x'?(delta>0?'KeyD':'KeyA'):(delta>0?'KeyS':'KeyW');
  console.log('Move',axis,destination,p.x,p.y);
  await page.keyboard.down(key);
  try {await page.waitForFunction(({axis,destination,sign})=>sign*(window.__qa.state.chefs[0][axis]-destination)>-.1,{axis,destination,sign:Math.sign(delta)},{timeout:90000});}
  finally {await page.keyboard.up(key);}
  console.log('Arrived',(await state()).chefs[0]);
 }
 async function face(key){await page.keyboard.down(key);await page.waitForFunction(key=>{const p=window.__qa.state.chefs[0];return key==='KeyW'?p.dy===-1:p.dy===1},key);await page.keyboard.up(key)}
 async function pick(){
  const signature=await page.evaluate(()=>JSON.stringify([window.__qa.state.chefs[0].item,window.__qa.state.stations.map(s=>s.item),window.__qa.state.bowls,window.__qa.state.served]));
  await page.keyboard.down('KeyE');
  try {await page.waitForFunction(signature=>JSON.stringify([window.__qa.state.chefs[0].item,window.__qa.state.stations.map(s=>s.item),window.__qa.state.bowls,window.__qa.state.served])!==signature,signature,{timeout:15000});}
  finally {await page.keyboard.up('KeyE');}
 }

 await move('x',1.5);await move('y',1.35);await face('KeyW');await pick();assert.equal((await state()).chefs[0].item.food,'tomato');
 await move('x',5.5);await face('KeyW');await pick();assert.equal((await state()).stations[3].item.stage,'raw');
 await page.keyboard.down('KeyF');await page.waitForFunction(()=>window.__qa.state.stations[3].item?.stage==='cut',{timeout:60000});await page.keyboard.up('KeyF');await pick();assert.equal((await state()).chefs[0].item.stage,'cut');
 await move('y',2.55);await move('x',2.5);await face('KeyS');await pick();assert.equal((await state()).stations[7].item.food,'tomato');
 await page.screenshot({path:path.join(output,'cooking.png')});
 await move('x',8.5);await move('y',1.35);await face('KeyW');await pick();assert.equal((await state()).chefs[0].item.stage,'bowl');
 await move('y',2.55);await move('x',2.5);await face('KeyS');
 await page.waitForFunction(()=>window.__qa.state.stations[7].cook>=5,{timeout:15000});await pick();assert.equal((await state()).chefs[0].item.stage,'soup');
 await move('x',10.5);await move('y',1.35);await face('KeyW');await pick();assert.equal((await state()).served,1);
 const served=await state();await page.screenshot({path:path.join(output,'served.png')});
 await page.keyboard.press('Escape');const pausedTime=(await state()).time;await page.waitForTimeout(250);assert.equal((await state()).time,pausedTime);await page.keyboard.press('Escape');
 await page.close();
 const padpage=await open('android-entry.html',true);
 async function button(seat,index,pressed){await padpage.evaluate(({seat,index,pressed})=>{window.qaPads[seat].buttons[index]={pressed,touched:pressed,value:Number(pressed)};window.qaPads[seat].timestamp++},{seat,index,pressed});await padpage.waitForTimeout(100)}
 await button(0,9,true);await button(0,9,false);assert.equal(await padpage.evaluate(()=>window.__qa.mode),'play');assert.equal(await padpage.evaluate(()=>window.__qa.solo),false);
 const before=await padpage.evaluate(()=>window.__qa.state.chefs);
 await padpage.evaluate(()=>{window.qaPads[0].axes=[0,1,0,0];window.qaPads[1].axes=[1,0,0,0]});await padpage.waitForTimeout(400);await padpage.evaluate(()=>{for(const p of window.qaPads)p.axes=[0,0,0,0]});await padpage.waitForTimeout(100);
 const after=await padpage.evaluate(()=>window.__qa.state.chefs);assert(after[0].y>before[0].y+.2);assert(after[1].x>before[1].x+.2);
 await padpage.screenshot({path:path.join(output,'two-pads.png')});
 await button(1,9,true);await button(1,9,false);assert.equal(await padpage.evaluate(()=>window.__qa.mode),'pause');
 const report={observer:'game.js appended read-only state getter; no model writes; separate smoke suite tests unmodified assets',physicalTvTested:false,physicalPhoneTested:false,keyboard:{served:served.served,score:served.score,time:served.time},simulatedStandardPads:{before,after,pause:true},errors};
 await fs.writeFile(path.join(output,'gameplay.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
