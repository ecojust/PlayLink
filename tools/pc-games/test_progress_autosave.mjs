// Tests the actual production progress loaders/serializers and the shared SDK.
// Rendering is excluded; Emberwake's separate browser test covers real run movement/reload.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const read = file => fs.readFileSync(root + file, 'utf8');
const sdk = read('playlink-joystick/playlink-gamepad.js');
function slice(file, start, end) {
  const source = read('game-library/web/' + file), from = source.indexOf(start);
  assert.ok(from >= 0, `${file}: start of production save module`);
  const to = source.indexOf(end, from + start.length);
  assert.ok(to > from, `${file}: end of production save module`);
  return source.slice(from, to);
}
const marker = '/* End PlayLink progress autosave. */';
const stores = [
  ...['tv.html', 'android-entry.html'].map(entry => ({
    id:'glup', key:'glup.v1', entry,
    code:slice('glup/' + entry,'const Save = {','// ---------------------------------------------------------------- Utilidades'),
    init:'Save.load()', data:'Save.data', mutate:"Save.open(1); Save.criasSet('juncos')['4,8']=1; Save.data.powers.stone=true; Save.write();",
    fresh:"Save.data.best.juncos=123; Save.write();", field:'best.juncos', changed:123,
    globals:{LEVELS:[{id:'embarcadero'},{id:'juncos'}]},
  })),
  ...['tv.html', 'android-entry.html'].map(entry => ({
    id:'bumble-basket', key:'bumble-basket.save.v1', entry,
    code:'var wc="bumble-basket.save.v1";' + slice('bumble-basket/' + entry,'function lh()','var Ua='),
    data:'Et', mutate:'Et.stars[3]=3; Et.unlocked=4; Et.album.apple=2; vs();',
    fresh:'Et.unlocked=5; vs();', field:'unlocked',changed:5,
  })),
  {id:'bloom-hop', key:'bloomhop-save', entry:'bloom-hop.js',
    code:'var ' + slice('bloom-hop/bloom-hop.js','At="bloomhop-save"','function An'),
    init:'var saved = new Ie()', data:'saved.data', mutate:'saved.data.cleared[3]=true; saved.data.gold[3]=true; saved.data.furthest=4; saved.data.powerUsed=true; saved.write();',
    fresh:'saved.data.furthest=5; saved.write();',field:'furthest',changed:5},
  {id:'nova-lancer', key:'novaLancer.progress.v1',entry:'nova-lancer.js',
    code:'var ' + slice('nova-lancer/nova-lancer.js','b2="novaLancer.progress.v1"','function Pf'),
    init:'us()',data:'us()',globals:{uv:()=>null},
    mutate:'Qm(3,{lives:2,bombs:1,score:4000}); M2("azure",{score:4000,hits:20,rank:"A",medal:true});',
    fresh:'Qm(4,{lives:2,bombs:1,score:5000});',field:'story.stage',changed:4},
  {id:'valle-morta',key:'valle-morta-profile',entry:'assets/index-CaE-fSPD.js',
    code:'var ' + slice('valle-morta/assets/index-CaE-fSPD.js','ul=`valle-morta-profile`',',Rl=' ) + ';',
    init:'var saved = new Ll()',data:'saved.data',
    mutate:'saved.recordRun({banked:500,wave:5,kills:22,cleared:5,earned:450,outcome:"extract"}); saved.buy("body.health");',
    fresh:'saved.grant(200);',field:'salvage',changed:640},
  {id:'marti',key:'arena.marti.save',entry:'game.js',
    code:'var ' + slice('marti/game.js','xn={get(', 'function Dg') + 'var Hi={save:"arena.marti.save"};' + slice('marti/game.js','let playLinkSaveReady = false;','(!At.ach') +
      'var Dt=null,Na=false;' + slice('marti/game.js','function e0(){',marker) + marker,
    data:'At',mutate:'Dt={date:"2026-12-06",p:{simit:21,dist:850},done:{}}; At.chick=4; At.ach.first=true; e0();',
    fresh:'Dt.p.simit=30; At.chick=5; e0();',field:'chick',changed:5},
];
function open(store,{stored=null,readError=false,search=''}={}) {
  const records = new Map(stored === null ? [] : [[store.key,typeof stored === 'string'?stored:JSON.stringify(stored)]]);
  const writes=[],statuses=[],timers=new Map(); let now=0,seq=0,failRead=readError,failWrite=false;
  const window = new EventTarget(); window.parent=window;
  const localStorage = window.localStorage = {
    getItem:key=>{if(failRead)throw Error('Storage read blocked');return records.get(key)??null;},
    setItem:(key,value)=>{if(failWrite)throw Error('Storage quota exceeded');records.set(key,String(value));writes.push({key,value:String(value)});},
    removeItem:key=>records.delete(key),
  };
  class SaveEvent extends Event { constructor(type,options){super(type,options);this.detail=options.detail;} }
  window.addEventListener('playlink:save-status',event=>{statuses.push(event.detail);event.preventDefault();});
  const document=Object.assign(new EventTarget(),{hidden:false,hasFocus:()=>true});
  const context=vm.createContext({window,localStorage,document,location:{search},navigator:{getGamepads:()=>[]},
    URLSearchParams,CustomEvent:SaveEvent,performance:{now:()=>now},...store.globals,
    setTimeout:(fn,delay)=>{const id=++seq;timers.set(id,{fn,due:now+delay});return id;},clearTimeout:id=>timers.delete(id)});
  const evaluate=source=>vm.runInContext(source,context);
  evaluate(sdk);evaluate(store.code);if(store.init)evaluate(store.init);
  const settle=async()=>{for(let i=0;i<14;i++)await Promise.resolve();};
  return {window,writes,statuses,evaluate,
    read:()=>records.has(store.key)?JSON.parse(records.get(store.key)):null,
    raw:()=>records.get(store.key),data:()=>JSON.parse(evaluate(`JSON.stringify(${store.data})`)),
    failWrites:value=>{failWrite=value;},failReads:value=>{failRead=value;},
    async advance(ms){const target=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.due<=target).sort((a,b)=>a[1].due-b[1].due)[0];if(!next)break;const[id,t]=next;timers.delete(id);now=t.due;t.fn();await settle();}now=target;await settle();},
  };
}
const valueAt=(object,path)=>path.split('.').reduce((value,key)=>value[key],object);
for(const store of stores) {
  test(`${store.id}/${store.entry}: existing progress roundtrips after30s; event saves and later updates survive`,async()=>{
    const game=open(store);
    assert.equal(game.writes.length,0,'initialization never writes a default save');
    game.evaluate(store.mutate);
    const eventWrites=game.writes.length;
    assert.ok(eventWrites>0,'existing gameplay event serializer still writes');
    const progress=game.data();
    await game.advance(29999);assert.equal(game.writes.length,eventWrites);
    await game.advance(1);assert.equal(game.writes.length,eventWrites+1);
    assert.deepEqual(game.statuses.map(status=>status.status),['saving','saved']);
    assert.equal(game.statuses[0].reason,'timer');
    assert.deepEqual(game.read(),progress);
    const reopened=open(store,{stored:game.read()});
    assert.deepEqual(reopened.data(),progress,'native loader restores the real progress schema');
    // An event save after capture must win over the older snapshot.
    game.window.addEventListener('playlink:save-status',event=>{
      if(event.detail.status==='saving')queueMicrotask(()=>game.evaluate(store.fresh));
    },{once:true});
    await game.advance(30000);
    assert.equal(valueAt(game.read(),store.field),store.changed);
    assert.deepEqual(game.statuses.map(status=>status.status),['saving','saved','saving','saved']);
    const committed=game.read();game.failWrites(true);
    await game.advance(30000);
    assert.deepEqual(game.read(),committed);
    assert.deepEqual(game.statuses.slice(-2).map(status=>status.status),['saving','error']);
  });
  test(`${store.id}/${store.entry}: unreadable/corrupt existing saves cannot be overwritten by defaults`,async()=>{
    const corrupt=open(store,{stored:'{broken'});
    await corrupt.advance(60000);assert.equal(corrupt.writes.length,0);assert.equal(corrupt.raw(),'{broken');
    const source=open(store);source.evaluate(store.mutate);const saved=source.read();
    const blocked=open(store,{stored:saved,readError:true});blocked.failReads(false);
    await blocked.advance(60000);assert.equal(blocked.writes.length,0);assert.deepEqual(blocked.read(),saved);
    assert.ok(!blocked.statuses.some(status=>status.status==='saved'));
    if(store.id==='valle-morta') assert.ok(blocked.statuses.some(status=>status.status==='error'),'memory-only fallback reports persistence failure');
  });
}
test('Marti capture/nosave/auto sessions never autosave lasting progress',async()=>{
  const store=stores.find(store=>store.id==='marti');
  for(const mode of ['capture','nosave','auto']){const game=open(store,{search:'?'+mode});await game.advance(60000);assert.equal(game.writes.length,0);assert.equal(game.statuses.length,0);}
});

test('Glup screenshot, cheat and jukebox modes do not periodically persist synthetic progression',async()=>{
  for(const store of stores.filter(store=>store.id==='glup')) for(const mode of ['escena','trucos','gramola']) {
    const game=open(store,{search:'?'+mode});game.evaluate('Save.data.powers.synthetic=true');
    await game.advance(60000);assert.equal(game.writes.length,0);assert.equal(game.statuses.length,0);
  }
});
