const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8765/harbor-kitchen/';
const output=process.env.OUTPUT||'/workspace/scratch/harbor-qa/recovery-evidence';
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const report={unmodifiedSource:true,physicalTvTested:false,physicalPhoneTested:false,cases:[]};
 for(const forced of [true,false]){
  const context=await browser.newContext({viewport:{width:1280,height:720},locale:'en-US'});
  if(forced)await context.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')||type==='experimental-webgl'?null:get.call(this,type,...args)}});
  const page=await context.newPage(),errors=[],failed=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()})});
  await page.goto(base+'tv.html',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('[data-renderer]'),null,{timeout:60000});
  const hud=page.locator('canvas[data-renderer]');
  assert.equal(await hud.getAttribute('data-renderer'),forced?'canvas-fallback':'realtime-3d');
  await page.locator('#solo').click();await page.keyboard.down('KeyS');await page.waitForTimeout(250);await page.keyboard.up('KeyS');
  if(forced){await page.screenshot({path:path.join(output,'no-webgl.png')});await page.keyboard.press('Escape');assert(!(await page.locator('#overlay').isHidden()));}
  else {
   await page.screenshot({path:path.join(output,'before-loss.png')});
   await page.evaluate(()=>{const gl=document.querySelector('canvas.world').getContext('webgl2');window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!window.qaLoss)throw Error('Context-loss extension absent');window.qaLoss.loseContext()});
   await page.waitForFunction(()=>document.querySelector('canvas[data-renderer]').dataset.renderer==='canvas-fallback');
   assert.equal(await page.locator('canvas.world').isVisible(),false);await page.waitForTimeout(500);
   await page.screenshot({path:path.join(output,'context-lost.png')});
   await page.evaluate(()=>window.qaLoss.restoreContext());await page.waitForFunction(()=>document.querySelector('canvas[data-renderer]').dataset.renderer==='realtime-3d',null,{timeout:60000});
   await page.waitForTimeout(1500);await page.screenshot({path:path.join(output,'context-restored.png')});
   assert.equal(await page.locator('canvas.world').isVisible(),true);
   await page.keyboard.press('Escape');assert(!(await page.locator('#overlay').isHidden()));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);report.cases.push({forcedNoWebGL:forced,errors,failed});await context.close();
 }
 await fs.writeFile(path.join(output,'recovery.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
