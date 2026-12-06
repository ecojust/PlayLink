const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict'),{chromium}=require('../../../desktop/node_modules/playwright');
// Native UI start -> common SDK 30s timer callback -> reload -> original Continue.
// Timer callbacks are advanced explicitly; game models are never mutated.
const root=path.resolve(__dirname,'../../..'),ids=(process.env.GAME_IDS||'story-thief,emberbrood,lumenrift').split(','),out=process.env.QA_OUTPUT||'/tmp/playlink-native-autosave-sessions';
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));try{res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const results=[];fs.mkdirSync(out,{recursive:true});
 for(const id of ids){const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/playlink-gamepad.js',r=>r.fulfill({contentType:'application/javascript; charset=utf-8',body:fs.readFileSync(root+'/playlink-joystick/playlink-gamepad.js','utf8')}));
 await page.addInitScript(()=>{window.__qaTimers=[];window.__qaSaves=[];const set=setTimeout.bind(window);window.setTimeout=(fn,ms,...args)=>{if(ms===30000)window.__qaTimers.push(()=>fn(...args));return set(fn,ms,...args)};addEventListener('playlink:save-status',e=>__qaSaves.push(e.detail));});
 try{
  await page.goto(`http://127.0.0.1:${server.address().port}/game-library/web/${id}/tv.html`,{waitUntil:'domcontentloaded',timeout:90000});
  const click=selector=>page.locator(selector).first().click({force:true,noWaitAfter:true,timeout:30000});
  if(id==='story-thief') await click('#t-new');
  if(id==='emberbrood') await click('.title-screen .primary');
  if(id==='lumenrift') await page.locator('button').filter({hasText:/点亮灯塔|Light the beacon/}).first().click({force:true,noWaitAfter:true,timeout:120000});
  await page.waitForFunction(()=>__qaTimers.length>0,null,{timeout:15000});
  await page.waitForTimeout(500);
  for(let tries=0;tries<12;tries++){
    await page.evaluate(()=>__qaTimers.shift()?.());
    await page.waitForTimeout(500);
    if(await page.evaluate(()=>__qaSaves.some(e=>e.status==='saved'))) break;
    if(id==='story-thief') await page.keyboard.press('Enter');
  }
  await page.waitForFunction(()=>__qaSaves.some(e=>e.status==='saved'),null,{timeout:10000});
  const first=await page.evaluate(()=>({events:__qaSaves,state:window.JoystickGameQA?.snapshot?.(),keys:Object.keys(localStorage)}));
  if(process.env.QA_CAPTURE) await page.screenshot({path:`${out}/${id}-before.png`}).catch(()=>{});
  await page.reload({waitUntil:'domcontentloaded',timeout:90000});
  if(id==='story-thief') await click('#t-continue');
  if(id==='emberbrood'){await click('.title-screen button:not(.primary)');await click('.overlay .primary');}
  if(id==='lumenrift') await page.getByRole('button',{name:/^▶\s*(继续|Resume)$/}).click({force:true,noWaitAfter:true,timeout:30000});
  await page.waitForTimeout(500);
  const after=await page.evaluate(()=>window.JoystickGameQA?.snapshot?.());
  const buttons=await page.locator('button:visible').allTextContents();
  if(process.env.QA_CAPTURE) await page.screenshot({path:`${out}/${id}-continue.png`}).catch(()=>{});
  assert.ok(after?.stage && !['title','menu'].includes(after.stage),`Continue stayed in ${after?.stage}`);
  assert.deepEqual(errors,[]);
  const stable=id==='emberbrood'?['seed','coin','act','node','roster','party','inventory','quests']:id==='story-thief'?['scene','score','inventory','visited']:['phase','wave','money','buildings','realm'];
  for(const field of stable) assert.deepEqual(after.gameplay[field],first.state.gameplay[field],`Continue restores ${field}`);
  results.push({id,passed:true,physicalControllerTested:false,syntheticIntervalTrigger:true,errors,before:first.state,after,saveStatuses:first.events.map(e=>e.status),saveKeys:first.keys,buttons});
 }catch(e){results.push({id,passed:false,error:e.message,errors,state:await page.evaluate(()=>window.JoystickGameQA?.snapshot?.()).catch(()=>null),buttons:await page.locator('button:visible').evaluateAll(buttons=>buttons.map(button=>({html:button.outerHTML,text:button.textContent}))).catch(()=>[])});if(process.env.QA_CAPTURE) await page.screenshot({path:`${out}/${id}-failure.png`}).catch(()=>{});}
 finally{await page.close();}console.log(JSON.stringify(results.at(-1)));fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));}
 await browser.close();server.close();if(results.some(r=>!r.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
