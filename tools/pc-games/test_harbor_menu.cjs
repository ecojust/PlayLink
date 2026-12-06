const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const source = readFileSync(join(__dirname,'../../game-library/web/harbor-kitchen/game.js'),'utf8').replace(/^import .*;\n/gm,'');

function kitchen(count=1) {
  const nodes={},document={activeElement:null,hidden:false,addEventListener(){},querySelector:()=>({})};
  const node=id=>nodes[id] ||= {id,hidden:false,disabled:false,setAttribute(){},removeAttribute(name){delete this[name];},toggleAttribute(name,on){if(on)this[name]=true;else delete this[name];},
    focus(){document.activeElement=this;},blur(){document.activeElement=null;},click(){this.onclick?.();},
    contains(element){return id==='modes'&&['solo','duo'].includes(element?.id);}};
  document.getElementById=node;
  let callbacks;
  const sandbox={document,performance:{now:()=>0},renderer:()=>()=>{},create:()=>({score:0,served:0,time:150}),
    step(){},requestAnimationFrame(){},addEventListener(){},
    PlayLinkGamepad:{connect(options){callbacks=options;}}};
  sandbox.window=sandbox;
  vm.createContext(sandbox);vm.runInContext(source,sandbox);
  callbacks.onPlayers(Array.from({length:count},(_,i)=>({id:i+1})));
  return {nodes,identity:()=>vm.runInContext('state',sandbox),read:()=>JSON.parse(vm.runInContext('JSON.stringify({mode,solo,seat,state})',sandbox)),
    press(key,id=1){callbacks.onInput({id,key,pressed:true});callbacks.onInput({id,key,pressed:false});}};
}

test('one controller can explicitly choose two-player mode and two controllers can choose solo',()=>{
  const one=kitchen();one.press('RIGHT');assert.equal(one.nodes.duo['data-gamepad-selected'],true);one.press('A');
  assert.deepEqual([one.read().mode,one.read().solo],['play',false]);
  const two=kitchen(2);two.press('LEFT');two.press('START');
  assert.deepEqual([two.read().mode,two.read().solo],['play',true]);
});

test('START keeps quick-start defaults and pause confirmation resumes without resetting the round',()=>{
  const one=kitchen();one.press('START');assert.equal(one.read().solo,true);
  const two=kitchen(2);two.press('START');assert.equal(two.read().solo,false);
  const round=two.identity();
  two.press('START');assert.equal(two.read().mode,'pause');
  two.press('A');assert.deepEqual([two.read().mode,two.read().solo],['play',false]);
  assert.equal(two.identity(),round,'Resume preserves the existing simulation');
  two.press('START');two.press('RIGHT');two.press('B');
  assert.equal(two.read().mode,'play','B resumes even when restart was selected');
  two.press('START');two.press('RIGHT');two.press('START');
  assert.deepEqual([two.read().mode,two.read().solo],['play',false],'Explicit restart retains the selected play mode');
  assert.notEqual(two.identity(),round,'Only the explicit restart replaces the simulation');
});

test('unassigned devices cannot activate menu buttons and pointer buttons remain available',()=>{
  const game=kitchen();game.press('START',99);assert.equal(game.read().mode,'menu');
  game.nodes.duo.click();assert.deepEqual([game.read().mode,game.read().solo],['play',false]);
  game.press('Y');assert.equal(game.read().seat,0,'Duo does not switch chefs');
});
