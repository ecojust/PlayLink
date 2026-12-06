import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const sdk = read('playlink-joystick/playlink-gamepad.js');
const kaboom = read('game-library/web/kaboom-arena/arena.js');
const story = kaboom.slice(kaboom.indexOf('var qi='), kaboom.indexOf('var ec=n=>document.getElementById'));
const storyHook = kaboom.slice(kaboom.indexOf('/* PlayLink story autosave:'), kaboom.indexOf('/* End PlayLink story autosave. */'));
const checkpoint = read('game-library/web/long-wind/checkpoint.js').replace(/^import .*$/gm, '').replace(/export /g, '');
const chapters = {};
for (const [id, file] of Object.entries({steppe:'steppe-D8ygY-uB.js',bamboo:'bamboo-D4bMiQa3.js',town:'town-DbPZJVkl.js'})) {
  chapters[id] = vm.runInNewContext(read('game-library/web/long-wind/assets/' + file).replace(/export\{.*$/, '') + ';e');
}
function open(kind, stored = {}, search = '') {
  const records = new Map(Object.entries(stored)), writes = [], events = [], timers = new Map();
  let time = 0, sequence = 0, fail = false;
  const window = new EventTarget(); window.parent = window;
  const storage = window.localStorage = {getItem:key=>records.get(key)??null,setItem:(key,value)=>{
    if (fail) throw Error('Quota exceeded'); records.set(key,value);writes.push({key,value});
  }};
  class SaveEvent extends Event {constructor(type, options) {super(type, options);this.detail=options.detail;}}
  window.addEventListener('playlink:save-status',e=>{events.push(e.detail);e.preventDefault();});
  const bus = {on(){},emit(){}}, calls=[];
  window.__full={game:{state:'title',director:{state:'title',wave:-1,begin(index){calls.push(['begin',index]);this.state='prewave';this.nextWave=index;window.__full.game.state='playing';}},
    resetArena(){calls.push(['reset']);},player:{setDrawn(value){calls.push(['draw',value]);}},
    setPaused(value){calls.push(['pause',value]);this.state=value?'paused':'playing';}}};
  const location={search,href:'https://example.test/long-wind/tv.html'+search,assign:url=>calls.push(['navigate',url])};
  const context=vm.createContext({window,document:{hidden:false},localStorage:storage,location,URL,URLSearchParams,history:{},
    chapters,chapter:chapters.steppe,bus,navigator:{getGamepads:()=>[]},CustomEvent:SaveEvent,performance:{now:()=>time},requestAnimationFrame(){},
    setTimeout:(fn,delay)=>{const id=++sequence;timers.set(id,{fn,due:time+delay});return id;},clearTimeout:id=>timers.delete(id)});
  const run=code=>vm.runInContext(code,context);
  run(sdk);
  if(kind==='kaboom') run(story+';var jr=localStorage,h=rp(jr),S=()=>false,playLinkStoryActive=()=>true;'+storyHook);
  else run(checkpoint);
  const settle=async()=>{for(let n=0;n<15;n++)await Promise.resolve();};
  return {window,events,writes,calls,run,read:key=>records.get(key),fail:()=>{fail=true;},async advance(ms){
    const target=time+ms;
    for(;;){const next=[...timers].filter(([,t])=>t.due<=target).sort((a,b)=>a[1].due-b[1].due)[0];if(!next)break;
      const [id,t]=next;timers.delete(id);time=t.due;t.fn();await settle();}
    time=target;await settle();
  }};
}
test('Kaboom native story checkpoint keeps choices, co-op and fighter progress through the real loader',async()=>{
  const game=open('kaboom');await game.advance(30000);assert.equal(game.writes.length,0);
  game.run('$1(h,"ignatius",{co:true,ff:true});q1(h,2);q1(h,0);h.run.ct=2;h.run.p[Nh[0].id]=0;');
  await game.advance(29999);assert.equal(game.writes.length,0);await game.advance(1);
  assert.deepEqual(game.events.map(e=>e.status),['saving','saved']);
  const saved=game.read('story'),reopened=open('kaboom',{story:saved});
  assert.equal(reopened.run('JSON.stringify(h)'),saved);
  assert.equal(reopened.run('h.run.i'),2);assert.equal(reopened.run('h.run.co'),true);
  game.window.addEventListener('playlink:save-status',e=>{if(e.detail.status==='saving')queueMicrotask(()=>game.run('q1(h,1)'));},{once:true});
  await game.advance(30000);assert.equal(JSON.parse(game.read('story')).run.i,3,'new native progress wins over a stale capture');
  const committed=game.read('story');game.run('playLinkStoryActive=()=>false');const writes=game.writes.length;await game.advance(30000);assert.equal(game.writes.length,writes,'online/other modes do not report a story save');game.run('playLinkStoryActive=()=>true');game.fail();await game.advance(30000);
  assert.equal(game.read('story'),committed);assert.equal(game.events.at(-1).status,'error');
});
test('Kaboom corrupt or invalid story data never turns into an automatic default overwrite',async()=>{
  for(const value of ['{broken',JSON.stringify({run:{id:'unknown',i:999}})]){
    const game=open('kaboom',{story:value});await game.advance(60000);
    assert.equal(game.writes.length,0);assert.equal(game.read('story'),value);
  }
});
test('Long Wind stores only validated wave checkpoint and Continue uses native reset paused',async()=>{
  const game=open('long-wind');await game.advance(30000);assert.equal(game.writes.length,0);
  game.run("Object.assign(window.__full.game,{state:'playing'});Object.assign(window.__full.game.director,{state:'fight',wave:2});");
  await game.advance(30000);
  assert.deepEqual(JSON.parse(game.read('wx.checkpoint.v1')),{version:1,level:'steppe',wave:2});
  assert.deepEqual(game.events.map(e=>e.status),['saving','saved']);
  const reopened=open('long-wind',{'wx.checkpoint.v1':game.read('wx.checkpoint.v1')});
  await reopened.run('autosave.load()');
  assert.deepEqual(reopened.calls,[['reset'],['draw',true],['begin',2],['pause',true]]);
  assert.equal(reopened.window.__full.game.state,'paused');
  assert.deepEqual(reopened.events.map(e=>e.status),['loading','loaded']);
  game.fail();await game.advance(30000);assert.equal(game.events.at(-1).status,'error');
});
test('Long Wind validates chapter/wave bounds, skips demos and does not serialize dead or completed arenas',async()=>{
  const game=open('long-wind');
  for(const value of [{version:2,level:'steppe',wave:0},{version:1,level:'../town',wave:0},{version:1,level:'steppe',wave:-1},{version:1,level:'steppe',wave:999}])assert.equal(game.run(`validateCheckpoint(${JSON.stringify(value)})`),null);
  for(const state of ['title','victory','defeat']){game.window.__full.game.state=state;await game.advance(30000);}
  assert.equal(game.writes.length,0);
  for(const flag of ['auto','capture','harness','nosave']){const demo=open('long-wind',{},'?'+flag);demo.window.__full.game.state='playing';await demo.advance(60000);assert.equal(demo.writes.length,0);}
  const other=open('long-wind',{'wx.checkpoint.v1':JSON.stringify({version:1,level:'town',wave:1})});
  await other.run('autosave.load()');
  const url=new URL(other.calls[0][1]);assert.equal(url.searchParams.get('level'),'town');assert.equal(url.searchParams.get('wave'),'2');assert.equal(url.searchParams.get('checkpoint'),'resume');
  const broken=open('long-wind',{'wx.checkpoint.v1':'{broken'});await broken.run('autosave.load()');assert.equal(broken.events.at(-1).status,'error');assert.equal(broken.read('wx.checkpoint.v1'),'{broken');
});
