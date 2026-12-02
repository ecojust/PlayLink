// Read-only observer is appended to game.js solely for assertions/navigation.
// No model state is assigned; all gameplay is driven by normal keyboard / SDK input.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8765/harbor-kitchen/';
const output=process.env.OUTPUT||'/workspace/scratch/harbor-qa/pads-evidence';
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
  await page.route('**/harbor-kitchen/art.js',async route=>{
   const response=await route.fetch(),body=await response.text();
   const marker='return function draw(state,now,solo,seat) {';
   assert(body.includes(marker));
   await route.fulfill({response,body:body.replace(marker,'window.__qaRender=()=>({render:{...gpu.info.render},memory:{...gpu.info.memory},programs:gpu.info.programs.length,width:gpu.domElement.width,height:gpu.domElement.height}); '+marker)});
  });
  if(pads)await page.addInitScript(()=>{
   window.qaPads=[0,1].map(index=>({id:'QA standard '+index,index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),timestamp:0}));
   Object.defineProperty(navigator,'getGamepads',{value:()=>window.qaPads});
  });
  await page.goto(base+entry+'?lang=en',{waitUntil:'networkidle'});await page.waitForFunction(()=>!!window.__qa,null,{timeout:60000}).catch(e=>{throw Error(e.message+'\nPage errors: '+errors.join('\n'))});return page;
 }
 const padpage=await open('android-entry.html',true);
 async function button(seat,index,pressed){await padpage.evaluate(({seat,index,pressed})=>{window.qaPads[seat].buttons[index]={pressed,touched:pressed,value:Number(pressed)};window.qaPads[seat].timestamp++},{seat,index,pressed});await padpage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))}
 await button(0,9,true);await padpage.waitForFunction(()=>window.__qa.mode==='play',null,{timeout:60000});await button(0,9,false);assert.equal(await padpage.evaluate(()=>window.__qa.solo),false);
 const before=await padpage.evaluate(()=>window.__qa.state.chefs);
 await padpage.evaluate(()=>{window.qaPads[0].axes=[0,1,0,0];window.qaPads[1].axes=[1,0,0,0]});
 await padpage.waitForFunction(before=>{const after=window.__qa.state.chefs;return after[0].y>before[0].y+.3&&after[1].x>before[1].x+.3},before,{timeout:60000});
 await padpage.evaluate(()=>{for(const p of window.qaPads)p.axes=[0,0,0,0]});
 const after=await padpage.evaluate(()=>window.__qa.state.chefs);
 await padpage.screenshot({path:path.join(output,'two-pads.png')});await padpage.locator('#stage').screenshot({path:path.join(output,'thumb.png')});
 await button(1,9,true);await padpage.waitForFunction(()=>window.__qa.mode==='pause',null,{timeout:60000});await button(1,9,false);
 const paused=await padpage.evaluate(()=>window.__qa.state.time);await padpage.waitForTimeout(300);assert.equal(await padpage.evaluate(()=>window.__qa.state.time),paused);
 await button(1,9,true);await padpage.waitForFunction(()=>window.__qa.mode==='play',null,{timeout:60000});await button(1,9,false);
 assert.deepEqual(errors,[]);
 const render=await padpage.evaluate(()=>({gpu:window.__qaRender(),frames:window.__qaFrames}));
 const report={render,observer:'game.js appended read-only state getter; no model writes; separate smoke suite tests unmodified assets',physicalTvTested:false,physicalPhoneTested:false,simulatedStandardPads:{before,after,pause:true},errors};
 await fs.writeFile(path.join(output,'pads.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
