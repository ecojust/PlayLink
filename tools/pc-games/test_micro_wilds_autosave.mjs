import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as rules from '../../game-library/web/micro-wilds/rules.js';
import * as saves from '../../game-library/web/micro-wilds/save-state.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const sdk=fs.readFileSync(root+'playlink-joystick/playlink-gamepad.js','utf8');
const source=fs.readFileSync(root+'game-library/web/micro-wilds/game.js','utf8').replace(/^import .*;\n/gm,'');

function fixture(now=10000){
 const visual={};visual.mesh=visual;
 const nodes=[{x:1,z:2,type:0,ready:now+12000,model:visual},{x:3,z:4,type:2,ready:0,model:{}}];
 const creatures=[{x:8,z:5,homeX:8,homeZ:5,type:'ant',hp:0,max:32,cooldown:0,direction:.8,trust:0,model:visual},
  {x:139,z:-143,homeX:139,homeZ:-140,type:'shield',hp:21,max:76,cooldown:now+650,direction:-1,trust:0,warden:true,model:visual},
  {x:95,z:-88,homeX:52,homeZ:-34,type:'blue',hp:100,max:100,cooldown:0,direction:2,trust:2,model:visual}];
 const run={...rules.newRun(),x:95,z:-88,stage:2,health:64,stock:[7,8,9,10],items:{spear:1,bait:3,saddle:1,salve:2},mounted:true,tame:creatures[2],heading:2};
 return {run,nodes,creatures};
}
test('micro exploration saves explicit gameplay and rebuilds tame/mount references with relative cooldowns',()=>{
 const original=fixture(), snapshot=saves.captureProgress(original.run,original.nodes,original.creatures,10000);
 assert.ok(snapshot);assert.doesNotThrow(()=>JSON.stringify(snapshot));
 assert.equal(JSON.stringify(snapshot).includes('model'),false);
 const fresh=fixture(0);fresh.creatures[0].hp=32;fresh.creatures[1].hp=76;
 const restored=saves.restoreProgress(JSON.parse(JSON.stringify(snapshot)),fresh.nodes,fresh.creatures,500);
 assert.deepEqual(restored.stock,[7,8,9,10]);assert.equal(restored.stage,2);assert.equal(restored.health,64);
 assert.equal(restored.mounted,true);assert.equal(restored.tame,fresh.creatures[2]);assert.notEqual(restored.tame,original.run.tame);
 assert.equal(fresh.nodes[0].ready,12500);assert.equal(fresh.nodes[0].model.visible,false);
 assert.equal(fresh.creatures[1].cooldown,1150);assert.equal(fresh.creatures[1].hp,21);assert.equal(fresh.creatures[0].hp,0);
});
test('invalid or incompatible exploration data is rejected before modifying a rebuilt world',()=>{
 const data=fixture(), good=saves.captureProgress(data.run,data.nodes,data.creatures,10000);
 for(const mutate of [v=>v.schemaVersion=2,v=>v.run.health=0,v=>v.run.stock[0]=-1,v=>v.run.tame=0,
  v=>v.run.items.saddle=0,v=>v.creatures[2].trust=0,v=>v.nodes[0].remaining=Infinity,v=>v.run.items.bad=1]){
  const bad=structuredClone(good);mutate(bad);assert.equal(saves.parseProgress(bad),null);
 }
 const bad=structuredClone(good);bad.nodes[1].x=99;
 const fresh=fixture(0), before=fresh.nodes[0].ready;
 assert.equal(saves.restoreProgress(bad,fresh.nodes,fresh.creatures,500),null);
 assert.equal(fresh.nodes[0].ready,before);
 assert.equal(saves.captureProgress({...data.run,health:0},data.nodes,data.creatures,10000),null);
});

function openGame(storage=new Map()){
 const elements=new Map(), timers=new Map(), statuses=[];let next=0,now=0;
 const document=Object.assign(new EventTarget(),{hidden:false,hasFocus:()=>true});
 class Element extends EventTarget{
  constructor(id){super();Object.assign(this,{id,hidden:false,disabled:false,style:{},children:[],attributes:{},textContent:''});}
  setAttribute(k,v){this.attributes[k]=v;}focus(){document.activeElement=this;}
  before(node){elements.set(node.id,node);}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}
  querySelector(tag){return document.getElementById(this.id+'-'+tag);}getContext(){return {clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){}};}
 }
 document.getElementById=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
 document.createElement=tag=>new Element(tag);
 const window=new EventTarget();window.parent=window;window.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 window.addEventListener('playlink:save-status',event=>{statuses.push(event.detail);event.preventDefault();});
 class SaveEvent extends Event{constructor(type,opts){super(type,opts);this.detail=opts.detail;}}
 const vector=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});},setScalar(){}});
 const model=()=>({position:vector(),rotation:{},scale:vector(),geometry:{dispose(){}},children:[{material:{dispose(){}}}],
  userData:{walking:[],spear:{},point:{},saddle:{}},clone(){return model();}});
 const scene={add(){},remove(){}};
 function random(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
 const context=vm.createContext({window,document,performance:{now:()=>now},...rules,...saves,
  makeWorld:()=>({scene,camera:{position:vector(),lookAt(){}},renderer:{render(){}},viewTarget:{set(){}}}),
  gait(){},height:()=>0,insect:model,person:model,resource:model,shadow:model,random,
  Event,CustomEvent:SaveEvent,URLSearchParams,location:{search:''},navigator:{getGamepads:()=>[]},
  requestAnimationFrame:()=>++next,cancelAnimationFrame(){},
  setTimeout:(callback,delay)=>{const id=++next;timers.set(id,{callback,due:now+delay});return id;},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(sdk,context);vm.runInContext(source,context);
 const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
 return {context,window,document,elements,storage,statuses,settle,
  evaluate:code=>vm.runInContext(code,context),
  async advance(ms){const until=now+ms;for(;;){const item=[...timers].filter(([,t])=>t.due<=until).sort((a,b)=>a[1].due-b[1].due)[0];if(!item)break;const[id,t]=item;timers.delete(id);now=t.due;t.callback();await settle();}now=until;await settle();}
 };
}

test('production game auto-saves live progress and Continue restores paused through keyboard/controller action',async()=>{
 const game=openGame();await game.advance(30000);assert.equal(game.storage.size,0);
 game.elements.get('start').onclick();
 game.evaluate("run.stage=2;run.health=65;run.stock=[4,5,6,7];run.items={spear:1,saddle:1,bait:2};run.tame=creatures.find(b=>b.type==='blue');run.tame.trust=2;run.mounted=true;run.x=95;run.z=-88;run.tame.x=95;run.tame.z=-88;nodes[0].ready=performance.now()+26000;creatures.find(b=>b.warden).hp=0;");
 await game.advance(29999);assert.equal(game.storage.size,0);
 await game.advance(1);assert.equal(game.storage.size,1);
 assert.deepEqual(game.statuses.map(s=>s.status),['saving','saved']);
 const saved=[...game.storage.values()][0];assert.equal(JSON.parse(saved).run.stage,2);
 const reopened=openGame(game.storage);assert.equal(reopened.elements.get('continue-save').hidden,false);
 assert.equal(reopened.document.activeElement.id,'continue-save');
 reopened.evaluate("action('A')");await reopened.settle();
 assert.equal(reopened.evaluate('mode'),'pause');assert.equal(reopened.evaluate('run.health'),65);
 assert.equal(reopened.evaluate('run.tame===creatures.find(b=>b.type===\'blue\')'),true);
 assert.equal(reopened.evaluate('run.mounted'),true);assert.equal(reopened.evaluate('creatures.find(b=>b.warden).hp'),0);
 assert.deepEqual(reopened.statuses.map(s=>s.status),['loading','loaded']);
 await reopened.advance(30000);assert.equal([...game.storage.values()][0],saved);
 reopened.evaluate("action('START')");assert.equal(reopened.evaluate('mode'),'play');
 reopened.evaluate("run.health=0;show('lost')");await reopened.advance(30000);
 assert.equal([...game.storage.values()][0],saved,'death must retain the last living save');
});
