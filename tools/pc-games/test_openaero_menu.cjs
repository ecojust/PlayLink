const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

const root = join(__dirname, '../../game-library/web/openaero-dfw');
const adapter = readFileSync(join(root, 'menu-gamepad.js'), 'utf8');
const main = readFileSync(join(root, 'assets/tv-D8oZm-mq.js'), 'utf8');
const native = readFileSync(join(root, 'assets/gamepad-CTiqvJqI.js'), 'utf8');

function game() {
  const events = {}, clicks = [], pads = [];
  let menu = true, ended = false;
  const sim = {paused:false};
  const host = {pressed:{},buttons:{},cancelled:false,players:[]};
  const document = {hidden:false,activeElement:null,addEventListener:(key,fn) => {events[key] = fn;}};
  const button = id => ({id,disabled:false,getClientRects:()=>[{}],
    click() {clicks.push(id);if (id==='btnStartFlight' || id==='btnFlyAgain') {menu=false;ended=false;sim.paused=false;}},
    focus() {document.activeElement=this;}});
  const nodes = Object.fromEntries(['btnStartFlight','btnFlyAgain','btnFlaps','btnPause','btnGear','btnBrakes','btnCamera','btnApApr'].map(id => [id,button(id)]));
  nodes.onboardingModal = {classList:{contains:()=>!menu},querySelectorAll:()=>[nodes.btnStartFlight,nodes.btnGear]};
  nodes.resultsCard = {classList:{contains:()=>!ended},querySelectorAll:()=>[nodes.btnFlyAgain]};
  document.getElementById = id => nodes[id];
  const sandbox = {document,navigator:{getGamepads:()=>pads},PlayLinkGamepad:{getGamepads:()=>pads},
    addEventListener:(key,fn)=>{events[key]=fn;},performance:{now:()=>0},
    HTMLSelectElement:class {},Event:class {},
    as:()=>({poll:()=>host,peek:()=>host,setPlaying(){}}),
    q:sim,C_:false,lh:null,Gy:nodes.onboardingModal,K:document.getElementById};
  sandbox.window = sandbox;
  vm.runInNewContext(adapter, sandbox);
  // Exercise the shipped menu and native flight code in their actual frame order.
  vm.runInNewContext(main.slice(main.indexOf('function os('), main.indexOf('var ss=',main.indexOf('function os('))), sandbox);
  vm.runInNewContext(native.slice(0,native.lastIndexOf('export{')) + ';globalThis.db={pollGamepad:T,PAD_CLICKS:d};', sandbox);
  vm.runInNewContext(main.slice(main.indexOf('function pb('), main.indexOf('var mb=',main.indexOf('function pb('))).replaceAll('import.meta.url', '"about:blank"'), sandbox);
  const controls = sandbox.os({sim,menuOpen:()=>menu,setPaused:paused=>{sim.paused=paused;},
    renderer:{domElement:{width:1280,height:720},getContext:()=>({getParameter:()=> 'WebGL 2',isContextLost:()=>false})}});
  const pad = {index:0,id:'Mapped Kitty',mapping:'standard',connected:true,
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  pads.push(pad);
  function frame() {controls.update(0);sandbox.pb();}
  function press(index,down) {pad.buttons[index]={pressed:down,value:Number(down)};frame();}
  return {events,clicks,pads,pad,sim,host,document,controls,frame,press,
    results(){ended=true;menu=false;},menu:()=>menu};
}

test('physical menu navigation starts flight once without also operating flaps or pause', () => {
  const g = game();
  g.frame();
  g.press(13,true);
  assert.equal(g.document.activeElement.id,'btnStartFlight');
  g.press(13,false);
  g.press(0,true);
  assert.equal(g.menu(),false);
  assert.deepEqual(g.clicks,['btnStartFlight']);
  g.frame();
  assert.deepEqual(g.clicks,['btnStartFlight'],'Held confirmation is not replayed as a flight action');
  g.press(0,false);
  g.pad.axes=[.65,-.4,0,.3];
  g.press(0,true);
  assert.deepEqual(g.clicks,['btnStartFlight','btnFlaps'],'New A press retains native flap mapping in flight');
  assert.ok(g.sim.pad.roll>0 && g.sim.pad.pitch>0 && g.sim.pad.trim>0,'Original analog flight axes still reach the simulator');
});

test('results confirmation is menu-only while focus and reconnect require a fresh press', () => {
  const g = game();
  g.pad.buttons[9]={pressed:true,value:1};
  g.frame();
  assert.deepEqual(g.clicks,[],'Connecting with START held does not launch');
  g.press(9,false);g.press(9,true);
  assert.deepEqual(g.clicks,['btnStartFlight']);
  g.press(9,false);
  g.results();
  g.events.blur();
  g.press(9,true);
  g.events.focus();g.frame();
  assert.deepEqual(g.clicks,['btnStartFlight']);
  g.press(9,false);g.press(9,true);
  assert.deepEqual(g.clicks,['btnStartFlight','btnFlyAgain'],'Result START is not also sent to native pause');
});

test('socket menu input and nonstandard-device fallback remain independent', () => {
  const g = game();
  g.pad.mapping='';
  g.frame();g.press(0,true);
  assert.deepEqual(g.clicks,[]);
  g.host.pressed={START:true};g.frame();
  assert.deepEqual(g.clicks,['btnStartFlight']);
  g.host.pressed={};g.frame();
  assert.equal(g.controls.buttons,g.host.buttons,'Playing controls remain the existing host buttons');
});
