import {craft,extent,goods,landmarks,move,newRun,objectives,recipes} from './rules.js';
import {gait,height,insect,makeWorld,person,random,resource,shadow} from './scene.js';
import {captureProgress,parseProgress,restoreProgress} from './save-state.js';
const $=id=>document.getElementById(id);
let rendered;
try { rendered=makeWorld($('world')); }
catch(error){ $('start').textContent='无法启动三维画面，请检查浏览器是否支持 WebGL。'; throw error; }
const {scene,camera,renderer,viewTarget}=rendered;
const hero=person(),heroShadow=shadow(2.1,2.5);scene.add(hero,heroShadow);
const keys=new Set(), pad=new Set(), native=new Set();
const code={ArrowLeft:'LEFT',ArrowRight:'RIGHT',ArrowUp:'UP',ArrowDown:'DOWN',KeyA:'LEFT',KeyD:'RIGHT',KeyW:'UP',KeyS:'DOWN',Enter:'A',Space:'A',KeyE:'B',KeyC:'X',KeyR:'Y',KeyQ:'SELECT',Escape:'START'};
let run=newRun(), nodes=[], creatures=[], mode='menu', selected=0, roomInfo, player;
let status='',statusUntil=0, attackUntil=0, last=0;
const GAME_ID='micro-wilds', SAVE_SLOT='journey';
let savedProgress=parseProgress(window.PlayLinkGamepad?.readSave(GAME_ID,SAVE_SLOT)), loadingSave=false;
const continueButton=document.createElement('button');
continueButton.id='continue-save';continueButton.textContent='继续上次搜救';
$('start').before(continueButton);
function syncContinue(){
  continueButton.hidden=!autosave||!savedProgress||!['menu','lost'].includes(mode);
  continueButton.disabled=loadingSave;
  if(mode==='menu')$('start').textContent=savedProgress?'重新开始':'进入温室';
}
const autosave=window.PlayLinkGamepad?.createAutosave?.({
  gameId:GAME_ID,slot:SAVE_SLOT,
  ready:()=>mode==='play'&&!loadingSave&&run.health>0&&run.stage<4,
  capture:()=>captureProgress(run,nodes,creatures,performance.now()),
  persist:value=>{
    if(!window.PlayLinkGamepad.writeSave(GAME_ID,SAVE_SLOT,value))return false;
    savedProgress=value;syncContinue();return true;
  },
  restore:value=>{
    const saved=parseProgress(value);if(!saved)return false;
    populate();
    const restored=restoreProgress(saved,nodes,creatures,performance.now());
    if(!restored){run=newRun();show('menu');return false;}
    run=restored;keys.clear();pad.clear();native.clear();attackUntil=0;statusUntil=0;
    savedProgress=saved;show('pause');say('存档已恢复。按 A / START 或选择继续，准备好后再出发。');
    return true;
  },
});
async function continueSaved(){
  if(loadingSave||!autosave)return;
  loadingSave=true;syncContinue();$('start').disabled=true;
  const loaded=await autosave.load();
  loadingSave=false;syncContinue();$('start').disabled=false;
  if(loaded!==true)say('无法读取这份进度，请重新开始。');
  $('start').focus();
}
continueButton.onclick=continueSaved;
const say=message=>{status=message;$('hint').textContent=message;statusUntil=performance.now()+4800;};
const distance=(a,b=run)=>Math.hypot(a.x-b.x,a.z-b.z);
const resourceTemplates=goods.slice(0,3).map((_,type)=>resource(type));
function makeNode(x,z,type){
  const model=resourceTemplates[type].clone();
  model.position.set(x,height(x,z),z);
  model.rotation.y=x;
  scene.add(model);
  nodes.push({x,z,type,model,ready:0});
}
function spawn(x,z,type){
  const model=insect(type);
  const scale={ant:1,shield:1.46,blue:1.62}[type];
  model.scale.setScalar(scale);const shade=shadow(2.8*scale,3.4*scale);scene.add(model,shade);
  const max={ant:32,shield:76,blue:100}[type];
  const bug={x,z,homeX:x,homeZ:z,type,model,shade,max,hp:max,cooldown:0,direction:0,pace:0,trust:0};
  creatures.push(bug);
  return bug;
}
function populate(){
  nodes.forEach(node=>scene.remove(node.model));
  creatures.forEach(bug=>{scene.remove(bug.model,bug.shade);bug.shade.geometry.dispose();bug.model.children[0].material.dispose();});
  nodes=[];creatures=[];
  const r=random(187);
  for(let i=0;i<186;i++){
    const x=(r()-.5)*344,z=(r()-.5)*344;
    if(Math.abs(z+89)>8)makeNode(x,z,i%3);
  }
  const caches=[[0,4],[22,-12],[51,-27],[92,-79],[143,-143]];
  for(const [x,z] of caches){
    for(let i=0;i<9;i++){
      const a=i*2.399;
      makeNode(x+Math.cos(a)*(3+i*.51),z+Math.sin(a)*(3+i*.51),i%3);
    }
  }
  spawn(13,-8,'ant');spawn(38,-23,'ant');spawn(61,-46,'shield');spawn(80,-65,'ant');
  spawn(128,-119,'shield');spawn(139,-140,'shield').warden=true;
  for(let i=0;i<21;i++){
    const x=(r()-.5)*328,z=(r()-.5)*328;
    if(Math.abs(z+89)>12 && landmarks.every(p=>distance(p,{x,z})>17)) spawn(x,z,i%4?'ant':'shield');
  }
  spawn(52,-34,'blue');spawn(88,-78,'blue');
}
function nearest(items,range,allowed=()=>true){
  return items.filter(allowed).map(item=>[distance(item),item]).filter(([d])=>d<=range).sort((a,b)=>a[0]-b[0])[0]?.[1];
}
function interact(now){
  const target=nearest(landmarks,3.3);
  if(target===landmarks[1]&&run.stage===0){
    run.stage=1;say('记录 01 · 我是林岚。桥塌了，蓝甲虫喜欢浆果。喂它两次，用鞍固定背带。');return;
  }
  if(target===landmarks[3]){
    if(run.stage!==2){say('先从断桥进入温室。');return;}
    if(creatures.some(bug=>bug.warden&&bug.hp>0)){say('灯塔下有一只守卫盾甲虫。');return;}
    run.stage=3;say('记录 02 · 电芯还在。用树脂与虫壳做接头，营地的中继就能送你回去。');return;
  }
  if(target===landmarks[0]){
    if(run.stage===3&&run.items.coupler){run.stage=4;show('won');return;}
    say(run.stage===3?'先制作中继接头。':'营地 · 喝下一滴露水，恢复生命。');run.health=100;return;
  }
  const tame=nearest(creatures,3.3,bug=>bug.type==='blue'&&bug!==run.tame);
  if(tame&&!run.tame){
    if(!run.items.bait){say('蓝甲虫闻到了你。制作浆果诱饵，再靠近喂食。');return;}
    run.items.bait--;tame.trust++;
    if(tame.trust===2){run.tame=tame;say('蓝甲虫认得你了。制作甲虫鞍，靠近后按 R / Y 骑乘。');}
    else say('蓝甲虫接受了诱饵。再喂一次。');
    return;
  }
  const node=nearest(nodes,3.2,item=>item.ready<=now);
  if(node){node.ready=now+26000;node.model.visible=false;run.stock[node.type]+=2;say(goods[node.type]+' +2');}
}
function ride(){
  if(run.mounted){
    if(run.z < -84 && run.z > -94){say('到达岸边后再下坐骑。');return;}
    run.mounted=false;say('已下坐骑');return;
  }
  if(!run.tame||distance(run.tame)>3.5||!run.items.saddle){say('需要靠近已驯服的蓝甲虫，并持有甲虫鞍。');return;}
  run.mounted=true;say('已骑乘 · 沿木板穿过水渠');
}
function attack(now){
  if(now<attackUntil)return;
  attackUntil=now+420;
  const bug=nearest(creatures,run.items.spear?4.3:2.6,b=>b.hp>0&&b.type!=='blue');
  if(!bug)return;
  bug.hp=Math.max(0,bug.hp-(run.items.spear?29:9));
  bug.cooldown=Math.max(bug.cooldown,now+500);
  if(bug.hp===0){run.stock[3]+=bug.type==='shield'?3:2;say('击败'+(bug.type==='shield'?'盾甲虫':'巡游蚁')+' · 虫壳 +'+(bug.type==='shield'?3:2));}
  else say('敌虫生命 '+bug.hp+'/'+bug.max);
}
function show(next){
  mode=next;
  $('panel').hidden=next==='play';
  const title=$('panel').querySelector('h1'), body=$('panel').querySelector('p');
  $('start').disabled=false;
  if(next==='pause'){title.textContent='暂停';body.textContent='继续搜救行动。';$('start').textContent='继续';}
  if(next==='lost'||next==='won'){
    title.textContent=next==='won'?'返程成功':'搜救中断';
    body.textContent=next==='won'?'电芯亮起，雨停了。返程记录里，林岚留下最后一条消息：「替我把蓝甲虫带出温室。」':'你倒在了温室里。重新出发可以恢复营地和野外资源。';
    $('start').textContent='重新开始';
  }
  if(next==='craft')paintCraft();
  syncContinue();
  paintRoom();
}
function paintCraft(){
  const recipe=recipes[selected];
  $('panel').querySelector('h1').textContent='制作';
  $('panel').querySelector('p').textContent='↑ ↓ 切换配方 · 回车 / A 制作 · C / X 返回';
  $('start').textContent=recipe?recipe.name+' · '+recipe.cost.map((n,i)=>n?goods[i]+' '+run.stock[i]+'/'+n:'').filter(Boolean).join('　'):'使用树脂药膏 · '+(run.items.salve||0)+' 份';
}
function action(key){
  if(loadingSave)return;
  const now=performance.now();
  if(mode==='craft'){
    if(key==='UP'||key==='DOWN'){const count=recipes.length+1;selected=(selected+count+(key==='DOWN'?1:-1))%count;paintCraft();}
    if(key==='X'||key==='START'||key==='B')show('play');
    if(key==='A'){if(recipes[selected])say(craft(run,recipes[selected]));else heal();paintCraft();}
    return;
  }
  if(mode!=='play'){
    if(!continueButton.hidden&&['UP','DOWN'].includes(key)){
      (document.activeElement===continueButton?$('start'):continueButton).focus();return;
    }
    if(key!=='A'&&key!=='START')return;
    if(!continueButton.hidden&&document.activeElement===continueButton){void continueSaved();return;}
    if(mode!=='pause'){keys.clear();pad.clear();native.clear();run=newRun();populate();attackUntil=0;statusUntil=0;}
    show('play');return;
  }
  if(key==='START')show('pause');
  if(key==='A')attack(now);
  if(key==='B')interact(now);
  if(key==='X')show('craft');
  if(key==='Y')ride();
  if(key==='SELECT')heal();
}
function heal(){
  if(run.items.salve&&run.health<100){run.items.salve--;run.health=Math.min(100,run.health+45);say('使用树脂药膏');}
  else say(run.health===100?'生命已满':'没有药膏');
}
function suspend(){keys.clear();pad.clear();native.clear();if(mode==='play'||mode==='craft')show('pause');}
$('start').onclick=()=>{$('start').focus();action('A');};
$('pause').onclick=()=>action('START');
window.addEventListener('keydown',event=>{
  const key=code[event.code];if(!key)return;
  event.preventDefault();
  if(!event.repeat&&!keys.has(event.code)){keys.add(event.code);action(key);}
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',suspend);
function paintRoom(){
  const inputName=player?.transport==='phone'?'手机手柄':player?.transport==='wifi'?'无线手柄':'游戏手柄';
  const seat=player?'玩家 '+player.id+' · '+inputName:'';
  $('connection').textContent=seat;
  const room=$('room');room.replaceChildren();
  if(mode==='play'||mode==='craft')return;
  const {qr,url,wifiController,addresses}=roomInfo||{};
  if(typeof qr==='string'&&qr){
    const img=document.createElement('img');
    img.alt='手机手柄二维码';
    img.src=qr.startsWith('data:image/')?qr:'data:image/png;base64,'+qr;
    room.append(img);
  }
  if(url)room.append('手机房间 '+url);
  if(wifiController?.port)room.append(document.createElement('br'),'无线手柄地址 '+(addresses?.[0]?addresses[0]+':':'')+wifiController.port);

  if(player)room.append(document.createElement('br'),seat);
}
const identity=info=>info&&[info.transport,info.id,info.controllerId].join(':');
window.PlayLinkGamepad?.connect({
  onPlayers(players){
    const active=players.find(candidate=>identity(candidate)===identity(player));
    if(player&&!active)suspend();
    player=active||players[0];paintRoom();
  },
  onInput(input){
    if(identity(input)!==identity(player))return;
    if(input.pressed&&!pad.has(input.key)){pad.add(input.key);action(input.key);}
    if(!input.pressed)pad.delete(input.key);
  },
});
if(window.PureGameHost){
  try { roomInfo=JSON.parse(window.PureGameHost.getInfo()||'{}'); } catch { roomInfo={}; }
  paintRoom();
  const hostKey={ArrowLeft:'LEFT',ArrowRight:'RIGHT',ArrowUp:'UP',ArrowDown:'DOWN',Enter:'A',b:'B',x:'X',y:'Y',Select:'SELECT',Backspace:'SELECT',a:'A',Start:'START',p:'START'};
  window.PureGame={
    roomInfo(info){roomInfo=info;paintRoom();},
    networkChanged(info){suspend();roomInfo=info;paintRoom();},
    focus(active){if(!active)suspend();},
    suspend(active){if(active)suspend();},
    key(code,pressed){
      const key=hostKey[code];if(!key)return;
      if(pressed&&!native.has(key)){native.add(key);action(key);}
      if(!pressed)native.delete(key);
    },
  };
}
const held=key=>pad.has(key)||native.has(key)||Array.from(keys).some(value=>code[value]===key);
function simulate(dt,now){
  const x=Number(held('RIGHT'))-Number(held('LEFT')), z=Number(held('DOWN'))-Number(held('UP'));
  if(x||z){
    const speed=(run.mounted?15:8.4)*dt/Math.hypot(x,z);
    run.heading=Math.atan2(-x,-z);
    if(!move(run,run.x+x*speed,run.z+z*speed))say('水渠无法徒步通过。走木板桥，骑乘蓝甲虫。');
    if(run.stage===1&&run.z<=-94)run.stage=2;
  }
  for(const bug of creatures){
    if(bug.hp<=0)continue;
    const d=distance(bug), aggressive=bug.type!=='blue'&&d<13;
    if(bug===run.tame&&run.mounted){
      Object.assign(bug,{x:run.x,z:run.z,direction:run.heading,pace:x||z?1:0});continue;
    }
    const follow=bug===run.tame;
    const tx=(aggressive||follow)?run.x:bug.homeX+Math.sin(now*.0007+bug.homeX)*3.4;
    const tz=(aggressive||follow)?run.z:bug.homeZ+Math.cos(now*.0007+bug.homeZ)*3.4;
    const gap=distance(bug,{x:tx,z:tz});
    bug.pace=0;
    if(gap>(follow?2.4:aggressive?1.7:.3)){
      const step=Math.min(gap,(follow?8.2:aggressive?4.4:1.3)*dt);
      const nx=bug.x+(tx-bug.x)/gap*step,nz=bug.z+(tz-bug.z)/gap*step;
      if(Math.abs(nz+89)>=5||Math.abs(nx-95)<=5){
        bug.direction=Math.atan2(bug.x-nx,bug.z-nz);
        bug.x=nx;bug.z=nz;bug.pace=aggressive||follow?1:.42;
      }
    }
    if(aggressive&&d<2.15&&now>bug.cooldown){
      bug.cooldown=now+1000;run.health=Math.max(0,run.health-(bug.type==='shield'?20:12));
      if(!run.health){show('lost');break;}
    }
  }
  nodes.forEach(node=>{node.model.visible=node.ready<=now&&distance(node)<48;});
  hero.userData.walking.forEach((leg,i)=>{leg.rotation.x=(x||z)&&!run.mounted?Math.sin(now*.012+i*Math.PI)*.47:run.mounted?-1:0;});
}
const map=$('map').getContext('2d');
function paintMap(){
  const coord=n=>80+n/extent*73;
  map.clearRect(0,0,160,160);map.fillStyle='#343f27';map.fillRect(5,5,150,150);
  map.fillStyle='#668c82';map.fillRect(5,coord(-89)-2,150,4);
  map.fillStyle='#deba76';map.fillRect(coord(95)-2,coord(-89)-3,4,6);
  landmarks.forEach((p,i)=>{
    map.fillStyle=i===[1,2,3,0][run.stage]?'#ffdb8a':'#87916c';
    map.fillRect(coord(p.x)-3,coord(p.z)-3,6,6);
  });
  map.fillStyle='#fff';map.beginPath();map.arc(coord(run.x),coord(run.z),3,0,2*Math.PI);map.fill();
}
function frame(now){
  const dt=(now-last)/1000;last=now;
  if(mode==='play'){
    const elapsed=Math.min(.4,dt);
    const steps=Math.max(1,Math.ceil(elapsed/.06));
    for(let i=0;i<steps&&mode==='play';i++)simulate(elapsed/steps,now);
  }
  const y=(x,z)=>Math.abs(z+89)<5&&Math.abs(x-95)<=5?-.16:height(x,z);
  for(const bug of creatures){
    bug.model.visible=bug.hp>0&&distance(bug)<52;
    bug.shade.visible=bug.model.visible;
    bug.shade.position.set(bug.x,y(bug.x,bug.z)+.09,bug.z);
    bug.model.position.set(bug.x,y(bug.x,bug.z),bug.z);
    bug.model.rotation.y=bug.direction;
    bug.model.userData.saddle.visible=bug===run.tame&&!!run.items.saddle;
    gait(bug.model,now/1000,mode==='play'?bug.pace:0);
  }
  heroShadow.visible=!run.mounted;
  heroShadow.position.set(run.x,y(run.x,run.z)+.09,run.z);
  hero.position.set(run.x,y(run.x,run.z)+(run.mounted?2.12:0),run.z);
  hero.rotation.y=run.heading;
  hero.userData.spear.visible=hero.userData.point.visible=!!run.items.spear;
  hero.rotation.x=now<attackUntil?-.31:0;
  camera.position.set(run.x,hero.position.y+6,run.z+11);
  camera.lookAt(run.x,hero.position.y+1.35,run.z-2);
  viewTarget.set(run.x,run.z);
  renderer.render(scene,camera);
  $('health').value=run.health;
  $('region').textContent=run.z<-94?'温室北岸':run.z<-68?'断桥水渠':run.z<-16?'苔径谷地':'坠落营地';
  $('region').textContent+=' · '+Math.round(run.x)+', '+Math.round(run.z);
  $('objective').textContent=objectives[run.stage]||'返程完成';
  $('stats').textContent=goods.map((name,i)=>name+' '+run.stock[i]).join('　');
  const target=nearest(landmarks,3.3)||nearest(nodes,3.2,n=>n.ready<=now)||nearest(creatures,3.3,b=>b.type==='blue');
  $('hint').textContent=now<statusUntil?status:target?'E / B · '+(target.name||goods[target.type]||'蓝甲虫'):'';
  paintMap();
  requestAnimationFrame(frame);
}
$('start').disabled=false;syncContinue();
if(savedProgress)continueButton.focus();
requestAnimationFrame(frame);
