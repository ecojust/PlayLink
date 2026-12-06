const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.resolve(__dirname, '../..'), base = path.join(root, 'game-library/web/wildbrush');
const source = file => fs.readFileSync(path.join(base, file), 'utf8');
const sdk = fs.readFileSync(path.join(root, 'playlink-joystick/playlink-gamepad.js'), 'utf8');
const hook = file => source('assets/' + file).split(/\/\* PlayLink exploration checkpoint[^]*?\*\//)[1].split('/* End PlayLink exploration checkpoint. */')[0];
function open(saved, query = '') {
  const window = new EventTarget(), document = Object.assign(new EventTarget(), {hidden:false});
  const records = new Map(saved === undefined ? [] : [['puretv:save:["wildbrush","exploration"]', saved]]), writes = [], statuses = [], timers = new Map(), frames = new Map();
  const nodes = {'.tt-begin span':new EventTarget(),'.tt-foot':new EventTarget()};
  document.querySelector = selector => nodes[selector];
  let serial=0, now=0, fail=false, pads=[{id:'test',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
  window.parent = {postMessage(){}};
  window.localStorage = {getItem:key => records.get(key) ?? null, setItem(key,value) {if(fail)throw Error('quota');writes.push(value);records.set(key,value)}, removeItem(key){if(fail)throw Error('quota');records.delete(key)}};
  class SaveEvent extends Event {constructor(type,opts){super(type,opts);this.detail=opts.detail}}
  window.addEventListener('playlink:save-status', event => {statuses.push(event.detail);event.preventDefault()});
  const sandbox=vm.createContext({window,document,navigator:{getGamepads:()=>pads},location:{search:query},URLSearchParams,CustomEvent:SaveEvent,console,
    setTimeout:(fn,delay)=>{const id=++serial;timers.set(id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id),
    requestAnimationFrame:fn=>{const id=++serial;frames.set(id,fn);return id},cancelAnimationFrame:id=>frames.delete(id)});
  vm.runInContext(sdk,sandbox);vm.runInContext(source('progress-save.js'),sandbox);
  const api=window.PlayLinkWildbrushSave, listeners={}, calls=[];
  const state={items:[],healthMax:5,staminaMax:1}, content={shrines:[],perchClaimed:false}, temples=[false,false], boss={defeated:false,rewardClaimed:false};
  const ctx={params:new URLSearchParams(query),ui:{started:false,toast:(...args)=>calls.push(['toast',...args])},
    player:{saveProgress:()=>structuredClone(state),restoreProgress:value=>{Object.assign(state,structuredClone(value));calls.push(['inventory',value])},progressSaveSafe:true,setInputHold:(key,value)=>calls.push(['hold',value])},
    content:{saveProgress:()=>structuredClone(content),restoreProgress:value=>{Object.assign(content,structuredClone(value));calls.push(['shrines',value])}},
    temples:{saveProgress:()=>[...temples],restoreProgress:value=>{temples.splice(0,2,...value);calls.push(['temples',value])}},
    caverns:{completed:false,restoreProgress(value){this.completed=value;calls.push(['caverns',value])}},
    boss:{active:false,saveProgress:()=>({...boss}),restoreProgress:value=>{Object.assign(boss,value);calls.push(['boss',value])}},
    events:{once:(key,fn)=>{(listeners[key]??=[]).push(fn)}}};
  const chest={mode:'idle',chests:[{def:{id:'heart',loot:{item:'heartContainer'}},opened:false},{def:{id:'key',loot:{key:1}},opened:false}],
    openInstant(id){this.chests.find(c=>c.def.id===id).opened=true;calls.push(['open',id])}};
  api.registerChests(chest);
  const settle=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
  const emit=async key=>{if(key==='game:start')ctx.ui.started=true;for(const fn of listeners[key]||[])fn();await settle()};
  return {api,ctx,window,document,nodes,state,content,temples,boss,chest,calls,writes,statuses,fail:()=>fail=true,
    saved:()=>records.get(api.KEY), attach:()=>api.attach(ctx),emit,
    async advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn();await settle()}now=end;await settle()},
    physicalX(){pads=[{id:'test',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===2,value:i===2?1:0}))}];for(const [id,fn] of [...frames]){frames.delete(id);fn()}},
    hostX(){for(const revision of [0,1])window.dispatchEvent(Object.assign(new Event('message'),{source:window.parent,origin:'tauri://localhost',data:{type:'puretv:controller-state',state:{revision,players:[{id:1,controllerId:'wifi',transport:'wifi',connected:true,buttons:{X:revision===1}}]}}}))},
    keyX(){window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyX'}))}};
}
function progress(game){Object.assign(game.state,{items:['heartContainer','brushflight','chromaBrush','emberCrest','frostCrest','lantern'],healthMax:7,staminaMax:1.4});game.content.shrines.push('blue','green','red','yellow');game.content.perchClaimed=true;game.temples.splice(0,2,true,true);game.ctx.caverns.completed=true;Object.assign(game.boss,{defeated:true,rewardClaimed:true});game.chest.chests[0].opened=true;}
test('Wildbrush 30-second permanent checkpoint restores through native hooks without replaying rewards',async()=>{
  const g=open();g.attach();await g.emit('game:ready');await g.advance(30000);assert.equal(g.writes.length,0);
  await g.emit('game:start');progress(g);await g.advance(29999);assert.equal(g.writes.length,0);await g.advance(1);
  assert.deepEqual(g.statuses.map(s=>s.status),['saving','saved']);const saved=g.saved();
  const next=open(saved);next.attach();await next.emit('game:ready');assert.match(next.nodes['.tt-begin span'].textContent,/继续探索/);assert.equal(next.calls.length,0,'no mutation before Continue');
  await next.emit('game:start');assert.deepEqual(next.state,g.state);assert.deepEqual(next.content,g.content);assert.deepEqual(next.temples,[true,true]);
  assert.deepEqual(next.calls.filter(c=>c[0]==='open'),[['open','heart']]);assert.equal(next.chest.chests[1].opened,false,'unfinished puzzle keys restart');
  assert.deepEqual(next.statuses.map(s=>s.status),['loading','loaded']);
  await next.advance(30000);assert.equal(next.saved(),saved,'resume does not duplicate permanent upgrades');
  const previous=next.saved();next.fail();await next.advance(30000);assert.equal(next.saved(),previous);assert.equal(next.statuses.at(-1).status,'error');
});
test('Wildbrush corrupt data is atomic and retained; native title X reset works on keyboard, physical and host controllers',async()=>{
  const original=open();progress(original);const good=JSON.parse(JSON.stringify(original.api.capture(original.ctx)));
  for(const corrupt of ['{bad',JSON.stringify({...good,version:2}),JSON.stringify({...good,chests:[{ids:['other'],opened:[]}]})]){
    const g=open(corrupt);g.attach();await g.emit('game:ready');assert.equal(g.api.loading,true);await g.advance(60000);assert.equal(g.saved(),corrupt);assert.equal(g.calls.length,0);
    assert.throws(()=>g.api.restore(g.ctx,{...good,player:{...good.player,healthMax:999}}));assert.equal(g.calls.length,0);
    g.keyX();assert.equal(g.api.loading,false);assert.equal(g.saved(),undefined);assert.match(g.nodes['.tt-begin span'].textContent,/开始探索/);
  }
  for(const action of ['physicalX','hostX']){const g=open(JSON.stringify(good));g.attach();await g.emit('game:ready');g[action]();assert.equal(g.saved(),undefined,action);assert.equal(g.calls.length,0)}
});
test('Wildbrush skips boss combat, item cinematics, chest animations and debug worlds',async()=>{
  for(const change of [g=>g.ctx.boss.active=true,g=>g.ctx.player.progressSaveSafe=false,g=>g.chest.mode='opening']){const g=open();g.attach();await g.emit('game:start');change(g);await g.advance(60000);assert.equal(g.writes.length,0)}
  for(const flag of ['warp=glowcap','items=lantern','capture','at=100,100']){const g=open(undefined,'?'+flag);g.attach();await g.emit('game:start');await g.advance(30000);assert.equal(g.writes.length,0)}
});
test('Wildbrush actual module adapters use silent inventory, exact maxima, native completion and safe spawn',()=>{
  const calls=[],state={healthMax:5,health:2,staminaMax:1,stamina:.1,position:{clone:()=>({fresh:true})}};
  const a={owned:new Set(),queue:[],active:false,grantSilently(item){this.owned.add(item);if(item==='heartContainer')state.healthMax++;calls.push(['item',item])},refreshPerks:()=>calls.push(['perks'])};
  const J={teleport:(point,facing)=>calls.push(['spawn',point,facing])},t={state,spawnPoint:point=>({...point,safe:true})};
  const player=vm.runInNewContext('({'+hook('player-CkkaLP26.js')+'})',{a,t,s:{isRespawning:false},S:true,J});
  player.restoreProgress({items:['heartContainer','cloudstep'],healthMax:8,staminaMax:1.8});assert.equal(state.healthMax,8);assert.equal(state.health,8);assert.equal(state.stamina,1.8);assert.equal(calls.at(-1)[0],'spawn');assert.equal(player.progressSaveSafe,true);
  a.queue.push('lantern');assert.equal(player.progressSaveSafe,false);
  const completed=[],content=vm.runInNewContext('({'+hook('content-Bz5FGI9s.js')+'})',{a:{complete:(...v)=>completed.push(v),bramble:{burnt:()=>completed.push('bramble')}},d:{setClaimed:()=>completed.push('claimed')}});
  content.restoreProgress({shrines:['red','blue'],perchClaimed:true});assert.deepEqual(completed,[['red',true],'bramble',['blue',true],'claimed']);
  const stages=[],temples=vm.runInNewContext('({'+hook('temples-DxtpdPb5.js')+'})',{e:{skipTo:s=>stages.push(['kiln',s])},i:{skipTo:s=>stages.push(['cistern',s])}});
  temples.restoreProgress([false,true]);assert.deepEqual(stages,[['cistern','done']]);
  assert.ok(source('assets/ui-Bw2183QT.js').includes('window.PlayLinkWildbrushSave?.loading||this.done||'),'title waits for valid Continue');
  assert.ok(source('assets/index-C-zXCmzN.js').includes('window.PlayLinkWildbrushSave?.attach(e)'),'attach follows all module creation');
});
test('Wildbrush native cave and boss restoration reopens the world without awarding a second item',()=>{
  const calls=[];
  const cave=vm.runInNewContext('({'+hook('caverns-DmpnhiFN.js')+'})',{
    A:{wake:value=>calls.push(['bridge',value])},C:{ignite:(index,value)=>calls.push(['brazier',index,value])},
    _:{lift:value=>calls.push(['veil',value])},I:value=>calls.push(['cave',value]),Mt:{openInstant:id=>calls.push(['chest',id])}});
  cave.restoreProgress(false);assert.equal(calls.length,0);cave.restoreProgress(true);
  assert.deepEqual(calls,[['bridge',true],['brazier',0,true],['brazier',1,true],['brazier',2,true],['veil',true],['cave',true],['chest','lantern']]);
  calls.length=0;
  const i={defeated:false,mode:'idle',chest:{setVisible:value=>calls.push(['visible',value]),setHeight:(...v)=>calls.push(['height',...v]),addCollider:()=>calls.push(['collider']),setOpen:(...v)=>calls.push(['lid',...v])}};
  const boss=vm.runInNewContext('({'+hook('boss-CoOiZ-we.js')+'})',{i,
    o:{setState:value=>calls.push(['boss',value]),setVisible:value=>calls.push(['boss-visible',value])},
    s:{floorY:4,center:{clone:()=>({arena:true})},setBodyCollider:value=>calls.push(['body',value])},
    v:{paint:{bloomVitality:(...v)=>calls.push(['bloom',...v])}}});
  boss.restoreProgress({defeated:true,rewardClaimed:false});assert.equal(i.mode,'chest');assert.equal(calls.some(c=>c[0]==='lid'),false);
  boss.restoreProgress({defeated:true,rewardClaimed:true});assert.equal(i.mode,'opened');assert.equal(i.defeated,true);assert.deepEqual(calls.find(c=>c[0]==='lid'),['lid',1.9,.35,.35]);
});
