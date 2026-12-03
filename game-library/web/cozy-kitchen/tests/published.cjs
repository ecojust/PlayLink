const { chromium } = require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
(async()=>{
 const base='https://ecojust.github.io/PlayLink/games/cozy-kitchen';
 const root=path.resolve(__dirname,'..');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets.json')));
 const assets=[];
 for(const item of manifest.files){
   const bytes=execFileSync('curl',['--fail','--silent','--show-error','--location','--max-time','30',`${base}/${item.path}?v=${item.sha256.slice(0,10)}`],{maxBuffer:4*1024*1024});
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),item.sha256,item.path);
   assets.push({path:item.path,bytes:bytes.length,sha256:item.sha256});
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
   await page.goto(`${base}/tv.html?v=0.2.0`);
   await page.waitForFunction(()=>window.kitchenDebug);
   assert.equal(await page.evaluate(()=>window.kitchenDebug.snapshot().status),'ready');
   await page.locator('#round-button').click();
   const before=await page.evaluate(()=>window.kitchenDebug.snapshot().players[0].x);
   await page.keyboard.down('KeyA');
   await page.waitForFunction(x=>window.kitchenDebug.snapshot().players[0].x<x-40,before);
   await page.keyboard.up('KeyA');
   const after=await page.evaluate(()=>window.kitchenDebug.snapshot().players[0].x);
   await page.keyboard.press('Escape');assert.equal(await page.locator('#pause-overlay').isVisible(),true);
   const pausedTime=await page.evaluate(()=>window.kitchenDebug.snapshot().timeLeft);
   await page.waitForTimeout(300);
   assert.equal(await page.evaluate(()=>window.kitchenDebug.snapshot().timeLeft),pausedTime);
   fs.mkdirSync(path.join(root,'qa/0.2.0'),{recursive:true});
   await page.screenshot({path:path.join(root,'qa/0.2.0/published-1280.png'),fullPage:true});
   assert.deepEqual(errors,[]);
   const report={url:base+'/tv.html?v=0.2.0',checkedAt:new Date().toISOString(),assets,keyboard:{before,after},paused:true,pausedTime,errors,physicalTvTested:false,physicalPhoneTested:false};
   fs.writeFileSync(path.join(root,'qa/0.2.0/publication.json'),JSON.stringify(report,null,2)+'\n');
   console.log(`Verified ${assets.length} public asset hashes, actual keyboard movement and pause.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
