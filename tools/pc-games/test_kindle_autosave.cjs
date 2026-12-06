const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'game-library/web/kindle/tv.html'),'utf8');
const start=html.indexOf('/* PlayLink Kindle exploration save:'),end=html.indexOf('/* End PlayLink Kindle exploration save. */',start);
const window={};vm.runInNewContext(html.slice(start,end),{window});const codec=window.PlayLinkKindleSave;
const plain=x=>JSON.parse(JSON.stringify(x));
function world(){return {seed:731,time:86.2,player:{pos:[125,71,40],vel:[1,2,3],up:[1,0,0],dir:[1,0,0],nrm:[1,0,0],face:[0,0,1],grounded:false,gliding:true,coyote:0,glideT:4,speed:8,airTime:3,strideAcc:.2,landed:0,wading:0,distance:519,leaps:12,update(){}},cam:{pitch:.4,fwd:[0,0,1],right:[1,0,0],pos:[122,70,30],target:[125,72,40],look:[0,0,1],up:[1,0,0],update(){}},beacons:Array.from({length:9},(_,i)=>({kindled:i<3,seen:i<5,mesh:{gpu:true}}))};}
test('Kindle exploration codec restores seed, movement, camera, beacons and elapsed progress without replacing behavior',()=>{
 const original=world(),save=codec.capture(original),copy=plain(save),fresh=world(),update=fresh.player.update,model=fresh.beacons[0].mesh;
 fresh.player.pos.fill(0);fresh.cam.fwd.fill(0);fresh.beacons.forEach(b=>b.kindled=false);
 assert.equal(codec.restore(fresh,copy),86.2);assert.deepEqual(plain(fresh.player.pos),[125,71,40]);assert.equal(fresh.player.update,update);assert.equal(fresh.beacons[0].mesh,model);assert.equal(fresh.beacons[2].lit,1);assert.equal(fresh.beacons[3].lit,0);
 assert.deepEqual(plain(codec.capture({...fresh,time:86.2})),copy);assert.equal(copy.beacons[0].mesh,undefined);
 original.player.pos[0]=0;assert.equal(copy.player.pos[0],125);assert.equal(save.player.pos[0],125);
});
test('Kindle rejects corrupt and incompatible saves before changing current world',()=>{
 for(const mutate of [s=>s.seed=-1,s=>s.version=2,s=>s.player.pos[0]=Infinity,s=>s.player.pos=[0,0,0],s=>s.beacons.pop(),s=>s.cam.pitch='bad',s=>s.time=-1]){
  const save=plain(codec.capture(world()));mutate(save);assert.equal(!!codec.valid(save),false);
  const fresh=world(),before=plain(fresh);assert.throws(()=>codec.restore(fresh,save));assert.deepEqual(plain(fresh),before);
 }
 const fresh=world(),save=plain(codec.capture(fresh));save.seed++;assert.throws(()=>codec.restore(fresh,save));
});
test('Kindle uses SDK 30s saves with existing slot, skips title/pause, and retains the exact exploration on reload',async()=>{
 const values=new Map(),timers=new Map(),events=[];let id=0;
 const w={localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},addEventListener(){},dispatchEvent:e=>{events.push(e.detail);return true;}};
 const env={window:w,navigator:{},document:{hidden:false,addEventListener(){}},location:{search:''},URLSearchParams,CustomEvent:class{constructor(t,o){Object.assign(this,o);}},setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},clearTimeout:i=>timers.delete(i)};
 vm.runInNewContext(fs.readFileSync(path.join(root,'playlink-joystick/playlink-gamepad.js'),'utf8'),env);
 const live=world();let active=false,pending;
 const lifecycle=w.PlayLinkGamepad.createAutosave({gameId:'kindle',slot:'exploration',ready:()=>active,capture:()=>codec.capture(live),read:()=>pending,restore:s=>{codec.restore(live,s);return true;}});
 const tick=async()=>{const [key,t]=[...timers][0];assert.equal(t.ms,30000);timers.delete(key);t.fn();await new Promise(setImmediate);};
 await tick();assert.equal(values.size,0);active=true;await tick();assert.deepEqual(events.map(e=>e.status),['saving','saved']);
 pending=w.PlayLinkGamepad.readSave('kindle','exploration');active=false;live.player.pos[0]=3;await tick();assert.equal(w.PlayLinkGamepad.readSave('kindle','exploration').player.pos[0],125);
 assert.equal(await lifecycle.load(),true);assert.equal(live.player.pos[0],125);assert.equal(events.at(-1).status,'loaded');lifecycle.stop();
});
