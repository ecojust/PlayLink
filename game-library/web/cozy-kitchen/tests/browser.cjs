// Run: NODE_PATH=/path/to/node_modules node tests/browser.cjs [base URL]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:5173';
const output=path.resolve(__dirname,'../qa');fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900},locale:'en-US'});
  const errors=[],requests=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  page.on('request',r=>requests.push(r.url()));
  const snap=()=>page.evaluate(()=>window.kitchenDebug.snapshot());
  const move=async(key,index,axis,target,direction)=>{
    await page.keyboard.down(key);
    try{await page.waitForFunction(({index,axis,target,direction})=>{const n=window.kitchenDebug.snapshot().players[index][axis];return direction>0?n>=target:n<=target;},{index,axis,target,direction},{timeout:6000});}
    catch(e){console.log('Movement failure',key,await snap());await page.screenshot({path:path.join(output,'failure.png'),fullPage:true});throw e;}finally{await page.keyboard.up(key);}
  };
  try{
    await page.goto(base+'/tv.html?lang=en');
    await page.waitForFunction(()=>window.kitchenDebug);
    assert.equal(await page.title(),'小小忙厨 · 双人厨房');
    await move('KeyA',0,'x',185,-1);await move('KeyW',0,'y',230,-1);
    assert.equal((await snap()).targets[0],'tomatoes');await page.keyboard.press('KeyE');
    assert.equal((await snap()).players[0].held,'tomato');checks.push('P1 actual keyboard ingredient pickup');
    await move('KeyS',0,'y',250,1);await move('KeyD',0,'x',430,1);await move('KeyS',0,'y',285,1);
    assert.equal((await snap()).targets[0],'island-a');await page.keyboard.press('KeyE');
    let s=await snap();assert.equal(s.players[0].held,null);assert.equal(s.stations.find(s=>s.id==='island-a').item,'tomato');assert.deepEqual(s.tasks,{move:true,pickup:true,place:true});
    await page.keyboard.press('KeyE');assert.equal((await snap()).players[0].held,'tomato');checks.push('P1 placement/retrieval and three practice tasks');
    await move('ArrowLeft',1,'x',260,-1);await move('ArrowUp',1,'y',230,-1);
    assert.equal((await snap()).targets[1],'onions');await page.keyboard.press('Space');
    assert.equal((await snap()).players[1].held,'onion');assert.equal((await snap()).players[0].held,'tomato');checks.push('P2 arrows/Space and independent held items');
    await page.screenshot({path:path.join(output,'gameplay-1280.png'),fullPage:true});
    await page.keyboard.press('Escape');s=await snap();assert.equal(s.paused,true);
    await page.keyboard.down('KeyS');await page.waitForTimeout(250);await page.keyboard.up('KeyS');assert.equal((await snap()).players[0].y,s.players[0].y);
    await page.keyboard.press('Escape');assert.equal((await snap()).paused,false);checks.push('Esc pause freezes positions and resumes');
    await page.keyboard.down('KeyD');await page.waitForTimeout(120);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
    assert.equal((await snap()).paused,true);await page.getByRole('button',{name:'继续练习'}).click();s=await snap();await page.waitForTimeout(200);assert.deepEqual((await snap()).players,s.players);checks.push('Blur pauses and clears held movement keys');
    await page.getByRole('button',{name:'重置厨房'}).click();s=await snap();assert.deepEqual(s.players.map(p=>[p.x,p.y,p.held]),[[430,478,null],[570,478,null]]);assert.equal(s.stations.every(s=>!s.item),true);assert.equal(await page.locator('#progress-count').textContent(),'0 / 3');
    await move('KeyD',0,'x',590,1);s=await snap();assert(s.players[1].x>620);assert(Math.hypot(s.players[1].x-s.players[0].x,s.players[1].y-s.players[0].y)>37.9);checks.push('Reset and actual keyboard pushing');
    await page.getByRole('button',{name:'全屏厨房'}).click();assert.equal(await page.evaluate(()=>!!document.fullscreenElement),true);await page.getByRole('button',{name:'全屏厨房'}).click();checks.push('Fullscreen enters/exits');
    await page.getByRole('button',{name:'重置厨房'}).click();
    const layouts=[];
    for(const [width,height] of [[1440,1000],[1280,720],[960,540],[390,844]]){
      await page.setViewportSize({width,height});await page.waitForTimeout(200);
      const layout=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,scrollHeight:document.documentElement.scrollHeight,sidebarScroll:document.querySelector('.sidebar').scrollHeight,sidebarClient:document.querySelector('.sidebar').clientHeight,canvas:JSON.parse(JSON.stringify(document.querySelector('canvas').getBoundingClientRect()))}));
      assert(layout.scrollWidth<=width,`horizontal overflow at ${width}`);assert(layout.canvas.width>0&&layout.canvas.height>0);layouts.push({width,height,...layout});
      await page.screenshot({path:path.join(output,`layout-${width}.png`),fullPage:true});
    }
    checks.push('English system/legacy lang=en remain Chinese; four viewport layouts');
    assert.deepEqual(errors,[]);assert(requests.every(url=>url.startsWith(base)), 'unexpected external requests');
    fs.writeFileSync(path.join(output,'browser-report.json'),JSON.stringify({checks,errors,layouts,requests:[...new Set(requests)],physicalTvTested:false,physicalPhoneTested:false},null,2));
    console.log(JSON.stringify({passed:checks.length,checks,errors},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
