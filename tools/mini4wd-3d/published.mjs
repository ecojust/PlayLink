import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const output=resolve(process.env.MINI4WD_QA_OUTPUT||'reference/docs/guide/mini4wd-3d/reports');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'});page.setDefaultTimeout(45000);
const errors=[],httpErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)httpErrors.push([r.status(),r.url()]);});
const url=process.env.MINI4WD_PUBLIC_URL||'https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html?v=1.0.0';
try{
 await page.goto(url);await page.waitForFunction(()=>window.__mini4wd&&!__mini4wd.renderError);
 await page.keyboard.press('Tab');await page.keyboard.press('Tab');await page.keyboard.press('Tab');await page.keyboard.press('Enter');await page.waitForFunction(()=>__mini4wd.screen==='play');
 const before=await page.evaluate(()=>__mini4wd.world.cars[0]);await page.keyboard.down('KeyS');await page.keyboard.down('KeyJ');
 await page.waitForFunction(z=>__mini4wd.world.cars[0].z>z+6,before.z);await page.keyboard.up('KeyS');await page.keyboard.up('KeyJ');
 const after=await page.evaluate(()=>__mini4wd.world.cars[0]);await page.screenshot({path:resolve(output,'published-1280.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.ok(after.z>before.z+6);
 await writeFile(resolve(output,'published-browser.json'),JSON.stringify({url,passed:true,before,after,errors,httpErrors,physicalTvTested:false},null,2)+'\n');console.log('PASS published Chinese entry, keyboard launch, real 3D driving, no JS/HTTP errors');
}finally{await browser.close();}
