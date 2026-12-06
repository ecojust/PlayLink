// Real entry smoke: normal keyboard start/Continue and real default save timer.
// Only animation-frame scheduling is stepped to bound software-GPU rendering;
// no game state, checkpoint, input adapter, or persistence callback is replaced.
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from '../../../desktop/node_modules/playwright/index.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url)), web=root+'game-library/web';
const output=process.env.WILDBRUSH_CAPTURE_DIR||'/tmp/playlink-wildbrush-checkpoint';
await mkdir(output,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://local').pathname;
 try{const target=path==='/playlink-gamepad.js'?root+'playlink-joystick/playlink-gamepad.js':resolve(web,'.'+path);
  if(!target.startsWith(root))throw Error('outside assets');
  res.setHeader('content-type',types[extname(target)]||'application/octet-stream');res.end(await readFile(target));
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const report={physicalControllerTested:false,modelMutationUsed:false,timerAccelerationUsed:false,
 animationFrames:'stepped native requestAnimationFrame',actions:[],errors:[],failedRequests:[]};
const record=async stage=>{report.stage=stage;await writeFile(output+'/report.json',JSON.stringify(report,null,2));console.log(stage);};
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:.5});
 page.setDefaultTimeout(90000);
 page.on('pageerror',error=>report.errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400)report.failedRequests.push({url:response.url(),status:response.status()});});
 await page.addInitScript(()=>{
  const nativeFrame=requestAnimationFrame.bind(window), pending=new Map();let sequence=0;
  window.requestAnimationFrame=callback=>{pending.set(++sequence,callback);return sequence;};
  window.cancelAnimationFrame=id=>pending.delete(id);
  window.__qaRenderFrame=()=>new Promise(resolve=>nativeFrame(now=>{const callbacks=[...pending.values()];pending.clear();for(const callback of callbacks)callback(now);resolve(callbacks.length);}));
  window.__qaStatuses=[];
  window.addEventListener('playlink:save-status',event=>window.__qaStatuses.push({...event.detail}));
 });
 const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:100});
 const boot=async()=>{
  await record('Waiting for production boot');
  await wait(()=>window.__wb?.bootTimes);
  await record('Rendering first two native frames');
  await page.evaluate(()=>window.__qaRenderFrame());
  await page.evaluate(()=>window.__qaRenderFrame());
  await wait(()=>window.__wb?.ready&&document.querySelector('.tt-begin')?.closest('.ready'));
  const observed=await page.evaluate(()=>({services:window.__wb.services,errors:window.__wb.errors,title:document.querySelector('.tt-begin span')?.textContent}));
  assert.deepEqual(observed.errors,[]);
  for(const name of ['player','content','ui','boss'])assert.equal(observed.services[name],'real',name+' must load its production module');
  return observed;
 };
 await page.goto(`http://127.0.0.1:${server.address().port}/wildbrush/tv.html?quality=low`,{waitUntil:'domcontentloaded',timeout:90000});
 report.initial=await boot();
 report.actions.push('Actual production entry booted with native modules');
 await record('Starting through ordinary Enter');
 await page.keyboard.press('Enter');
 await wait(()=>window.__wb.ctx.ui.started);
 await page.evaluate(()=>window.__qaRenderFrame());
 await wait(()=>window.__wb.ctx.player.progressSaveSafe);
 const key='puretv:save:["wildbrush","exploration"]';
 await wait(key=>localStorage.getItem(key)!==null,key,65000);
 report.before=await page.evaluate(key=>({snapshot:JSON.parse(localStorage.getItem(key)),statuses:window.__qaStatuses,errors:window.__wb.errors}),key);
 assert.equal(report.before.snapshot.version,1);
 assert.ok(report.before.statuses.some(status=>status.status==='saved'&&status.reason==='timer'));
 assert.deepEqual(report.before.errors,[]);
 report.actions.push('Ordinary Enter started; real 30-second scheduler persisted exploration checkpoint');
 await record('Reloading saved exploration checkpoint');
 await page.reload({waitUntil:'domcontentloaded',timeout:90000});
 report.continueTitle=await boot();
 assert.match(report.continueTitle.title,/继续探索/);
 await page.keyboard.press('Enter');
 await wait(()=>window.__qaStatuses.some(status=>status.status==='loaded'));
 report.after=await page.evaluate(key=>({snapshot:JSON.parse(localStorage.getItem(key)),statuses:window.__qaStatuses,errors:window.__wb.errors,
  player:window.__wb.ctx.player.saveProgress(),content:window.__wb.ctx.content.saveProgress(),temples:window.__wb.ctx.temples.saveProgress(),
  caverns:window.__wb.ctx.caverns.completed,boss:window.__wb.ctx.boss.saveProgress(),started:window.__wb.ctx.ui.started,
  position:window.__wb.ctx.player.state.position.toArray(),camp:window.__wb.ctx.terrain.landmarks.spawn.toArray(),
  campHeight:window.__wb.ctx.terrain.heightAt(window.__wb.ctx.terrain.landmarks.spawn.x,window.__wb.ctx.terrain.landmarks.spawn.z)+.08}),key);
 assert.equal(report.after.started,true);
 assert.deepEqual(report.after.snapshot,report.before.snapshot);
 for(const key of ['player','content','temples','caverns','boss'])assert.deepEqual(report.after[key],report.before.snapshot[key],key+' restored through native module');
 assert.equal(report.after.position[0],report.after.camp[0]);assert.equal(report.after.position[2],report.after.camp[2]);
 assert.ok(Math.abs(report.after.position[1]-report.after.campHeight)<1e-5);
 assert.deepEqual(report.after.errors,[]);assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedRequests,[]);
 report.actions.push('Reload Continue + ordinary Enter restored native progress at the outdoor camp');
 console.log(JSON.stringify({passed:true,actions:report.actions,output}));
}catch(error){report.failure=String(error);throw error;}
finally{await writeFile(output+'/report.json',JSON.stringify(report,null,2));await browser?.close();await new Promise(resolve=>server.close(resolve));}
