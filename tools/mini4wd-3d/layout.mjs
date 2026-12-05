// Final layout checks after the notice flow fix; uses only ordinary menu/key actions.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const output=resolve(process.env.MINI4WD_QA_OUTPUT||'reference/docs/guide/mini4wd-3d/reports');await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'});page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const report=[];
try{
 await page.goto((process.env.PLAYLINK_BASE_URL||'http://127.0.0.1:8765')+'/mini4wd-3d/tv.html?lang=en');await page.waitForFunction(()=>window.__mini4wd);
 await page.click('#start-button');await page.keyboard.down('KeyS');await page.keyboard.down('KeyJ');await page.waitForFunction(()=>__mini4wd.world.cars[0].z>18);await page.keyboard.up('KeyS');await page.keyboard.up('KeyJ');
 // Keep the source screenshot intact; the catalog uses the very same actual-play frame.
 await page.screenshot({path:resolve(output,'cover-1280.png')});
 await page.keyboard.press('Escape');await page.click('#continue-button');await page.selectOption('#players','2');
 for(const [width,height]of [[1280,720],[960,540],[720,480]]){
  await page.setViewportSize({width,height});await frames();
  const metrics=await page.evaluate(()=>{const panel=document.querySelector('.menu-panel'),notice=document.querySelector('#notice'),room=document.querySelector('#room');const r=panel.getBoundingClientRect(),n=notice.getBoundingClientRect(),c=room.getBoundingClientRect();return {viewport:[innerWidth,innerHeight],bodyOverflow:document.documentElement.scrollWidth>innerWidth,panel:{x:r.x,y:r.y,width:r.width,height:r.height,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight},noticeInNormalFlow:getComputedStyle(notice).position==='relative',roomNoticeOverlap:!room.hidden&&c.bottom>n.top};});
  assert.equal(metrics.bodyOverflow,false);assert.ok(metrics.panel.x>=0&&metrics.panel.y>=0);assert.ok(metrics.panel.x+metrics.panel.width<=width+1);assert.ok(metrics.panel.y+metrics.panel.height<=height+1);assert.equal(metrics.noticeInNormalFlow,true);assert.equal(metrics.roomNoticeOverlap,false);report.push(metrics);
  await page.screenshot({path:resolve(output,`final-menu-${width}.png`)});
 }
 assert.deepEqual(errors,[]);
 await writeFile(resolve(output,'layout.json'),JSON.stringify({passed:true,metrics:report,errors},null,2)+'\n');console.log('PASS final layout at 1280x720, 960x540, 720x480 and actual gameplay cover');
}finally{await browser.close();}
