const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8765/harbor-kitchen/';
const output=process.env.OUTPUT||'/workspace/scratch/harbor-qa/evidence';
(async()=>{
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const report={browser:await browser.version(),physicalTvTested:false,physicalPhoneTested:false,cases:[]};
 for(const [width,height] of [[1280,720],[960,540]]){
  const context=await browser.newContext({viewport:{width,height},locale:'en-US'});
  const page=await context.newPage(), errors=[],failed=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()})});
  await page.goto(base+'tv.html?lang=en',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('canvas[data-renderer]')?.dataset.renderer==='realtime-3d',null,{timeout:60000});
  await page.screenshot({path:path.join(output,`menu-${width}.png`)});
  await page.locator('#duo').click(); await page.waitForTimeout(600);
  await page.keyboard.down('KeyS');await page.keyboard.down('ArrowRight');await page.waitForTimeout(300);await page.keyboard.up('KeyS');await page.keyboard.up('ArrowRight');
  await page.screenshot({path:path.join(output,`play-${width}.png`)});
  const metrics=await page.evaluate(()=>({document:{w:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,h:document.documentElement.clientHeight,sh:document.documentElement.scrollHeight},stage:(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})(),canvas:[...document.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height,displayW:c.clientWidth,displayH:c.clientHeight})),heading:document.querySelector('#heading').textContent,legend:document.querySelector('#legend').textContent}));
  await page.keyboard.press('Escape');await page.waitForTimeout(150);
  if(await page.locator('#overlay').isHidden())throw Error('Pause did not show overlay');
  await page.keyboard.press('Escape');await page.waitForTimeout(100);
  if(!await page.locator('#overlay').isHidden())throw Error('Resume did not hide overlay');
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert(metrics.document.sw<=width);assert(metrics.document.sh<=height);
  report.cases.push({viewport:{width,height},renderer:await page.locator('canvas[data-renderer]').getAttribute('data-renderer'),metrics,errors,failed});
  await context.close();
 }
 await fs.writeFile(path.join(output,'smoke.json'),JSON.stringify(report,null,2));
 await browser.close(); console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
