const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 const checks=[];const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const snap=()=>p.evaluate(()=>window.kitchenDebug.snapshot());
 try{
  await p.goto('http://127.0.0.1:5173/tv.html');await p.waitForFunction(()=>window.kitchenDebug);
  await p.locator('#fullscreen').focus();await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.fullscreenElement?.className),'workspace');assert.equal((await snap()).status,'ready');
  await p.locator('#fullscreen').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>!!document.fullscreenElement),false);assert.equal((await snap()).status,'ready');
  await p.locator('#restart').focus();await p.keyboard.press('Enter');assert.equal((await snap()).status,'ready');
  checks.push('Ready toolbar buttons honor Enter without starting the round');
  await p.locator('#round-button').focus();await p.keyboard.press('Enter');assert.equal((await snap()).status,'playing');
  await p.keyboard.down('KeyD');await p.waitForTimeout(180);await p.keyboard.press('Escape');assert.equal((await snap()).paused,true);
  await p.keyboard.down('KeyD');await p.keyboard.press('Escape');const before=(await snap()).players[0].x;
  await p.keyboard.down('KeyD');await p.waitForTimeout(200);assert.equal((await snap()).players[0].x,before);
  await p.keyboard.up('KeyD');await p.keyboard.down('KeyD');await p.waitForTimeout(180);await p.keyboard.up('KeyD');assert((await snap()).players[0].x>before);
  checks.push('Paused held movement does not reactivate from OS repeats; fresh press moves');
  await p.keyboard.down('KeyA');await p.waitForTimeout(150);await p.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal((await snap()).paused,true);
  await p.locator('#resume').click();const blurBefore=(await snap()).players[0].x;
  await p.keyboard.down('KeyA');await p.waitForTimeout(180);assert.equal((await snap()).players[0].x,blurBefore);await p.keyboard.up('KeyA');
  checks.push('Blur clears movement; subsequent repeat after resume stays inactive');
  console.log(JSON.stringify({phase:'input cases',checks,errors}));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(require('node:path').resolve(__dirname,'../qa/0.2.0/input-review.json'),JSON.stringify({checks,errors,timing:'Regular key events and real time for toolbar/pause/blur; terminal focus is covered separately by root tests/round-end.cjs'},null,2));
  console.log(JSON.stringify({passed:checks.length,checks,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
