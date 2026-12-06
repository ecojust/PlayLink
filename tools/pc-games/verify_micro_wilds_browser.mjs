// Full-entry manual QA: ordinary keyboard actions, real 30-second autosave, then reload/Continue.
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),web=root+'game-library/web';
const output=process.env.MICRO_CAPTURE_DIR||'/tmp/playlink-micro-autosave';await mkdir(output,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://local').pathname;try{const target=path==='/playlink-gamepad.js'?root+'playlink-joystick/playlink-gamepad.js':resolve(web,'.'+path);if(!target.startsWith(root))throw Error();res.setHeader('content-type',types[extname(target)]||'application/octet-stream');res.end(await readFile(target));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
const report={physicalControllerTested:false,actions:[],errors:[]};
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:.5});
 page.setDefaultTimeout(90000);
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.addInitScript(()=>{window.saveStatuses=[];window.addEventListener('playlink:save-status',event=>saveStatuses.push({status:event.detail.status,reason:event.detail.reason}));});
 const url=`http://127.0.0.1:${server.address().port}/micro-wilds/tv.html`;
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>!document.getElementById('start').disabled,null,{timeout:60000});
 await page.bringToFront();
 report.actions.push('Actual production entry booted');
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.getElementById('panel').hidden);
 await page.keyboard.down('d');
 await page.waitForFunction(()=>!document.getElementById('region').textContent.endsWith('0, 3'),null,{timeout:60000});
 await page.keyboard.up('d');
 report.actions.push('Enter starts game; ordinary D moves character');
 const slot='puretv:save:'+JSON.stringify(['micro-wilds','journey']);
 await page.waitForFunction(key=>{const raw=localStorage.getItem(key);return raw&&JSON.parse(raw).run.x>0;},slot,{timeout:90000});
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),slot);
 assert.equal(saved.schemaVersion,1);assert.ok(saved.run.x>0);assert.ok(saved.run.health>0);
 report.saved={x:saved.run.x,z:saved.run.z,health:saved.run.health,stage:saved.run.stage,nodes:saved.nodes.length,creatures:saved.creatures.length};
 report.beforeStatuses=await page.evaluate(()=>saveStatuses);
 assert.ok(report.beforeStatuses.some(value=>value.status==='saved'&&value.reason==='timer'));
 await page.keyboard.press('Escape');
 const capture=async name=>{const session=await page.context().newCDPSession(page);try{const result=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});await writeFile(output+'/'+name,Buffer.from(result.data,'base64'));}finally{await session.detach();}};
 await capture('before-reload-paused.png');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.getElementById('continue-save')&&!document.getElementById('continue-save').hidden,null,{timeout:60000});
 assert.equal(await page.evaluate(()=>document.activeElement.id),'continue-save');
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#panel h1').textContent==='暂停',null,{timeout:60000});
 await page.waitForFunction(()=>saveStatuses.some(value=>value.status==='loaded'));
 await page.waitForFunction(saved=>document.getElementById('region').textContent.includes(`${Math.round(saved.x)}, ${Math.round(saved.z)}`)&&Number(document.getElementById('health').value)===saved.health,saved.run,{timeout:60000});

 report.afterStatuses=await page.evaluate(()=>saveStatuses);
 report.restored=await page.evaluate(()=>({panel:document.querySelector('#panel h1').textContent,region:document.getElementById('region').textContent,health:Number(document.getElementById('health').value)}));
 assert.equal(report.restored.health,saved.run.health);
 assert.ok(report.restored.region.includes(`${Math.round(saved.run.x)}, ${Math.round(saved.run.z)}`));
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.x,slot),saved.run.x);
 assert.deepEqual(report.errors,[]);report.actions.push('Real timer saves; reload + focused Continue Enter restores paused at saved position');
 await writeFile(output+'/report.json',JSON.stringify(report,null,2));
 await capture('after-continue-paused.png');
 console.log(JSON.stringify(report));
}catch(error){report.failure=String(error);throw error;}
finally{await writeFile(output+'/report.json',JSON.stringify(report,null,2));await browser?.close();await new Promise(resolve=>server.close(resolve));}
