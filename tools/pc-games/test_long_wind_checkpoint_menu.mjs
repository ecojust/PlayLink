// Browser UI regression with a minimal native-game fixture; not a graphics/hardware claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
const root=new URL('../../game-library/web/long-wind/',import.meta.url);
test('checkpoint title offers pointer, keyboard and gamepad choices without native any-click starting twice',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 try {
  await page.route('https://checkpoint.test/**',async route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(path==='fixture.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:`<div class="wx"><div class="title"><div class="go">点击 · 启程</div></div></div><script type="module">
    window.events=[];window.nativeStarts=0;window.__full={game:{state:'title',resetArena(){events.push('reset')},player:{setDrawn(){}},director:{begin(wave){events.push(['begin',wave]);__full.game.state='playing';}},setPaused(value){events.push(['pause',value]);this.state='paused'},input:{requestLock(){}}}};
    localStorage.setItem('wx.checkpoint.v1',JSON.stringify({version:1,level:'steppe',wave:2}));
    window.PlayLinkGamepad={createAutosave(options){return{async load(){await options.restore(options.read());}}}};
    window.checkpoint=await import('./checkpoint.js');
    addEventListener('pointerdown',()=>{if(__full.game.state==='title')nativeStarts++},true);
    addEventListener('keydown',event=>{if(event.code==='Enter'&&__full.game.state==='title')nativeStarts++});
   </script>`});
   try{return route.fulfill({contentType:'application/javascript',body:await fs.readFile(new URL(path,root),'utf8')})}catch{return route.fulfill({status:404,body:''})}
  });
  await page.goto('https://checkpoint.test/fixture.html');
  const buttons=page.locator('#long-wind-checkpoint button');
  await buttons.first().waitFor({state:'visible'});
  assert.equal(await buttons.first().textContent(),'继续 · 第一章 · 第 3 战');
  await page.keyboard.press('ArrowRight');assert.equal(await buttons.nth(1).getAttribute('data-selected'),'true');
  await page.evaluate(()=>checkpoint.checkpointMenu({LEFT:true}));
  assert.equal(await buttons.first().getAttribute('data-selected'),'true');
  await buttons.first().click();
  assert.deepEqual(await page.evaluate(()=>events),['reset',['begin',2],['pause',true]]);
  assert.equal(await page.evaluate(()=>nativeStarts),0);
  await page.reload();await buttons.first().waitFor({state:'visible'});
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(()=>events),[['begin',0]]);
  assert.equal(await page.evaluate(()=>nativeStarts),0);
  await page.reload();await buttons.first().waitFor({state:'visible'});
  await page.evaluate(()=>checkpoint.checkpointMenu({A:true}));
  assert.deepEqual(await page.evaluate(()=>events),['reset',['begin',2],['pause',true]]);
 }finally{await browser.close();}
});
