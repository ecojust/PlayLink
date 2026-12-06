import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {installCareerAutosave, loadProfile} from '../src/js/save.js';
import {newProfile} from '../src/js/sim/career.js';

test('30-second career autosave preserves existing Continue format, excludes guests and reports quota failure',async()=>{
 const data=new Map(),timers=new Map(),statuses=[];let clock=0,id=0,fail=false;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v);}};
 const window={dispatchEvent:e=>{statuses.push(e.detail);return true;},addEventListener(){}};
 const context={window,globalThis:null,document:{hidden:false,addEventListener(){}},navigator:{},location:{search:''},URLSearchParams,
  Date:{now:()=>clock},CustomEvent:class {constructor(type,options){this.type=type;Object.assign(this,options);}},
  setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:clock+delay});return id;},clearTimeout:key=>timers.delete(key)};
 vm.runInNewContext(fs.readFileSync(new URL('../../../../playlink-joystick/playlink-gamepad.js',import.meta.url),'utf8'),context);
 const app={mode:'title',profile:null};const session=installCareerAutosave(app,window.PlayLinkGamepad);
 const step=async ms=>{clock+=ms;for(const [key,timer]of [...timers])if(timer.at<=clock){timers.delete(key);timer.fn();}for(let i=0;i<10;i++)await Promise.resolve();};
 await step(30000);assert.equal(data.size,0);
 app.mode='hub';app.profile=newProfile('Kitty');app.profile.coins=734;
 await step(29999);assert.equal(data.size,0);await step(1);
 assert.equal(loadProfile().name,'Kitty');assert.equal(loadProfile().coins,734);
 assert.ok(statuses.some(s=>s.status==='saving'));assert.equal(statuses.at(-1).status,'saved');
 app.profile.guest=true;app.profile.coins=999;await step(30000);assert.equal(loadProfile().coins,734);
 app.profile.guest=false;fail=true;await step(30000);assert.equal(statuses.at(-1).status,'error');assert.equal(loadProfile().coins,734);
 session.stop();
});
