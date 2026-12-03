// The elapsed time is virtual; state changes only through the normal start button and game loop.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'..'),output=path.join(root,'qa/0.2.0');
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.clock.install();
  await page.goto('http://127.0.0.1:5173/tv.html');await page.waitForFunction(()=>window.kitchenDebug);
  await page.locator('#round-button').click();
  await page.clock.runFor(180500);
  const ended=await page.evaluate(()=>window.kitchenDebug.snapshot());
  assert.equal(ended.status,'ended');assert.equal(ended.timeLeft,0);assert(ended.missed>0);
  assert.equal(await page.locator('#round-overlay').isVisible(),true);
  assert.equal(await page.locator('#round-button').evaluate(b=>document.activeElement===b),true);
  await page.keyboard.press('KeyE');await page.keyboard.down('KeyW');await page.clock.runFor(600);await page.keyboard.up('KeyW');
  assert.deepEqual(await page.evaluate(()=>window.kitchenDebug.snapshot()),ended);
  await page.screenshot({path:path.join(output,'round-ended-960.png'),fullPage:true});
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>window.kitchenDebug.snapshot().status),'playing');
  assert.equal(await page.evaluate(()=>window.kitchenDebug.snapshot().cleanPlates),2);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,'round-end.json'),JSON.stringify({clock:'Playwright virtual clock; normal start/replay input; no state writes',endedStatus:ended.status,timeLeft:ended.timeLeft,missed:ended.missed,terminalFrozen:true,replay:true,errors},null,2)+'\n');
  console.log('Virtual-time end, freeze, focused replay, and Enter restart passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
