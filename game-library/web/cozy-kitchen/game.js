import { createState, start, step, targetFor, interact, actionLabel, workLabel, ITEM_NAMES, RECIPES, CHOP_TIME, COOK_TIME, WASH_TIME } from './model.js?v=0.2.0';
import { drawKitchen, createChef, drawItem, drawPotContents } from './art.js?v=0.2.0';
const $ = id => document.getElementById(id);
const pressed = new Set();
let state = createState(), paused = false, scene, lastUi = '', lastEvent = -1;
const gameKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyE','Space','KeyF','ShiftRight'];
const colors = [0x4f917d, 0xd68971];
const clock = seconds => `${String(Math.floor(Math.ceil(Math.max(0,seconds))/60)).padStart(2,'0')}:${String(Math.ceil(Math.max(0,seconds))%60).padStart(2,'0')}`;
function message(text) { $('message').textContent = text; }
function updateUi() {
  if(lastEvent!==state.eventId){lastEvent=state.eventId;if(state.event)message(state.event);}
  const signature=JSON.stringify([state.status,Math.ceil(state.timeLeft),state.score,state.served,state.missed,state.cleanPlates,state.dirtyPlates,state.plateReturns.length,state.players.map(p=>p.held),state.orders.map(o=>[o.id,Math.ceil(o.remaining)])]);
  if(signature===lastUi)return;
  lastUi=signature;
  $('timer').textContent=clock(state.timeLeft);
  $('timer').classList.toggle('urgent',state.timeLeft<=30&&state.status==='playing');
  $('score').textContent=state.score;
  $('served').textContent=state.served;
  $('clean-count').textContent=state.cleanPlates;
  $('dirty-count').textContent=state.dirtyPlates;
  $('returning-count').textContent=state.plateReturns.length;
  $('clean-count').classList.toggle('empty',state.cleanPlates===0);
  state.players.forEach((p,i)=>$('held-'+i).textContent=p.held?ITEM_NAMES[p.held]:'空手');
  $('order-list').innerHTML=state.orders.map(order=>{
    const ratio=Math.max(0,Math.min(1,order.remaining/order.total));
    return `<article class="order-card ${order.recipe} ${order.remaining<=20?'urgent':''}"><div class="order-top"><b class="order-name">${RECIPES[order.recipe].label}</b><span class="order-time">${Math.ceil(order.remaining)}秒</span></div><p class="order-recipe">2 × 切好的${order.recipe==='tomato'?'番茄':'洋葱'} <span>＋ 净盘</span></p><div class="order-progress"><div class="order-fill" style="width:${ratio*100}%"></div></div></article>`;
  }).join('');
  $('order-summary').textContent=state.status==='ready'?'开门后开始计时，先和搭档分好工。':state.status==='ended'?`本轮完成 ${state.served} 单 · 超时 ${state.missed} 单`:`完成 ${state.served} 单 · 超时 ${state.missed} 单 · 优先做快到期的订单`;
  $('round-overlay').hidden=state.status==='playing';
  if(state.status==='ready'){
    $('round-kicker').textContent='开门前，先分好工';
    $('round-title').textContent='两位主厨，准备营业';
    $('round-copy').textContent='每锅放入 2 份同种切好的食材，煮熟后用净盘装汤，再送到出餐口。';
    $('round-stats').textContent='限时 3 分钟 · 只有 2 个盘子 · 出餐后记得回收洗盘';
    $('round-button').textContent='开门营业 ↗';
  }else if(state.status==='ended'){
    $('round-kicker').textContent='辛苦了，主厨们';
    $('round-title').textContent=state.served?'今日营业结束':'打烊啦，再练一次吧';
    $('round-copy').textContent=state.served>=5?'合作默契！这间厨房已经有模有样。':'试着分工：一人切菜煮汤，一人装盘出餐和洗盘。';
    $('round-stats').textContent=`得分 ${state.score} · 完成 ${state.served} 单 · 超时 ${state.missed} 单`;
    $('round-button').textContent='再来一局 ↗';
  }
}
function updatePause(){
  $('pause-overlay').hidden=!paused;
  $('pause').setAttribute('aria-label',paused?'继续游戏':'暂停游戏');
  $('pause').title=paused?'继续（Esc）':'暂停（Esc）';
  $('pause').innerHTML=paused?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg>':'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
}
function setPaused(value,reason){
  if(!scene||state.status!=='playing')return;
  paused=value;pressed.clear();updatePause();
  $('pause-reason').textContent=reason||'计时、锅里的汤和手头工作都已暂停。';
  (paused?$('resume'):$('stage')).focus({preventScroll:true});
}
function reset(){
  state=createState();lastUi='';lastEvent=-1;pressed.clear();paused=false;updatePause();updateUi();
  message('厨房已重置。分好工，再按“开门营业”开始新一轮。');
  $('round-button').focus({preventScroll:true});
}
function begin(){
  if(!scene)return;
  if(state.status==='ended')reset();
  if(state.status!=='ready')return;
  pressed.clear();start(state);updateUi();$('stage').focus({preventScroll:true});
  message('开始营业！每锅需要两份切好的同种食材，净盘只有两个。');
}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))return;
  if(event.code==='Enter'&&state.status!=='playing'&&!event.repeat&&!event.target.closest('button')){event.preventDefault();begin();return;}
  if(event.code==='Escape'&&!event.repeat){event.preventDefault();setPaused(!paused);return;}
  if(!gameKeys.includes(event.code))return;
  if(event.code==='Space'&&event.target.closest('button'))return;
  event.preventDefault();
  if(paused||!scene||state.status!=='playing')return;
  if(event.repeat&&!pressed.has(event.code))return;
  pressed.add(event.code);
  if(!event.repeat&&(event.code==='KeyE'||event.code==='Space')){
    const index=event.code==='KeyE'?0:1;
    const result=interact(state,index);updateUi();message(`${index+1}P · ${result}`);
  }
});
window.addEventListener('keyup',event=>pressed.delete(event.code));
window.addEventListener('blur',()=>{pressed.clear();if(scene&&!paused)setPaused(true,'窗口失去焦点，计时与烹饪已自动暂停。');});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pressed.clear();if(scene&&!paused)setPaused(true,'你离开了页面，计时与烹饪已自动暂停。');}});
$('round-button').addEventListener('click',begin);
$('pause').addEventListener('click',()=>setPaused(!paused));
$('resume').addEventListener('click',()=>setPaused(false));
$('restart').addEventListener('click',reset);
$('stage').addEventListener('pointerdown',event=>{if(!paused&&state.status==='playing'&&!event.target.closest('button'))$('stage').focus({preventScroll:true});});
$('fullscreen').addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.querySelector('.workspace').requestFullscreen();
    if(!paused&&state.status==='playing')$('stage').focus({preventScroll:true});
  }catch{message('当前浏览器不支持全屏，仍可在此页面正常游玩。');}
});
class KitchenScene extends Phaser.Scene{
  constructor(){super('Kitchen');}
  create(){
    scene=this;drawKitchen(this,state.stations);
    this.chefs=state.players.map((p,i)=>createChef(this,i));
    this.heldSprites=[null,null];this.stationSprites=new Map();this.potSprites=new Map();this.plateSprites=[];this.returnSprite=null;
    this.focusRings=this.add.graphics().setDepth(800);this.progressBars=this.add.graphics().setDepth(790);
    this.stationLabels=new Map();
    state.stations.filter(s=>['stove','plates','returns','sink','board'].includes(s.type)).forEach(s=>this.stationLabels.set(s.id,this.add.text(s.x,s.y+s.h/2+12,'',{fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'11px',fontStyle:'bold',color:'#466347',backgroundColor:'#eae4cc',padding:{x:4,y:3}}).setOrigin(.5,0).setDepth(780)));
    this.playerTags=state.players.map((p,i)=>this.add.text(0,0,`${i+1}P`,{fontFamily:'Arial,sans-serif',fontSize:'12px',fontStyle:'bold',color:i===0?'#396e5e':'#a55d48',backgroundColor:i===0?'#e5f2dc':'#fae7d7',padding:{x:7,y:4}}).setOrigin(.5,0).setDepth(900));
    this.hints=state.players.map((p,i)=>this.add.text(0,0,'',{fontFamily:'"Microsoft YaHei","Noto Sans CJK SC",sans-serif',fontSize:'12px',color:'#fffdf1',backgroundColor:i===0?'#315f51':'#a96e55',padding:{x:9,y:7}}).setOrigin(.5,1).setDepth(1000));
    this.add.text(500,610,'拿放：E / 空格    ·    长按切菜、洗盘：F / 右 Shift',{fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'12px',color:'#7d8566'}).setOrigin(.5).setDepth(100);
    $('loading').hidden=true;updateUi();this.renderState(0);$('round-button').focus({preventScroll:true});
    window.kitchenDebug=Object.freeze({snapshot:()=>JSON.parse(JSON.stringify({...state,paused,targets:state.players.map((_,i)=>targetFor(state,i)?.id||null)}))});
  }
  update(time,delta){
    if(!paused&&state.status==='playing'){
      const axis=(positive,negative)=>Number(pressed.has(positive))-Number(pressed.has(negative));
      step(state,delta/1000,[{x:axis('KeyD','KeyA'),y:axis('KeyS','KeyW'),work:pressed.has('KeyF')},{x:axis('ArrowRight','ArrowLeft'),y:axis('ArrowDown','ArrowUp'),work:pressed.has('ShiftRight')}]);
      if(state.status==='ended')pressed.clear();
      updateUi();
      if(state.status==='ended')$('round-button').focus({preventScroll:true});
    }
    this.renderState(time);
  }
  bar(x,y,ratio,color){
    this.progressBars.fillStyle(0x526657,.3).fillRoundedRect(x-30,y,60,6,3);
    if(ratio>0)this.progressBars.fillStyle(color).fillRoundedRect(x-30,y,Math.max(4,60*Math.min(1,ratio)),6,3);
  }
  renderState(time){
    this.focusRings.clear();this.progressBars.clear();
    state.players.forEach((p,i)=>{
      const moving=!paused&&state.status==='playing'&&(i===0?['KeyW','KeyA','KeyS','KeyD']:['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']).some(k=>pressed.has(k));
      const target=targetFor(state,i),working=!paused&&state.status==='playing'&&pressed.has(i===0?'KeyF':'ShiftRight')&&workLabel(state,i);
      const bob=moving?Math.sin(time/80)*2:working?Math.sin(time/60)*1.5:0;
      this.chefs[i].setPosition(p.x,p.y+bob).setDepth(p.y+2).setFacing(p.facing.x,p.facing.y);
      this.chefs[i].setRotation(moving?Math.sin(time/100)*.035:working?Math.sin(time/65)*.025:0);
      this.playerTags[i].setPosition(p.x,p.y+11);
      if((this.heldSprites[i]?.getData('kind')||null)!==p.held){
        this.heldSprites[i]?.destroy();this.heldSprites[i]=p.held?drawItem(this,p.held).setData('kind',p.held):null;
      }
      this.heldSprites[i]?.setPosition(p.x+18,p.y-32+bob).setDepth(p.y+3).setScale(.82);
      this.hints[i].setVisible(!!target&&!paused&&state.status==='playing');
      if(target&&!paused&&state.status==='playing'){
        this.focusRings.lineStyle(3,colors[i],.85).strokeRoundedRect(target.x-target.w/2-3,target.y-target.h/2-3,target.w+6,target.h+6,8);
        const shared=i===1&&targetFor(state,0)?.id===target.id;
        const work=workLabel(state,i);
        this.hints[i].setText(work?`长按 ${i===0?'F':'右 Shift'} · ${work}`:`${i===0?'E':'空格'} · ${actionLabel(state,i)}`).setPosition(Math.max(140,Math.min(860,target.x)),target.y-target.h/2-12-(shared?38:0));
      }
    });
    state.stations.forEach(s=>{
      let sprite=this.stationSprites.get(s.id);
      if((sprite?.getData('kind')||null)!==s.item){
        sprite?.destroy();this.stationSprites.delete(s.id);
        if(s.item){sprite=drawItem(this,s.item).setData('kind',s.item);this.stationSprites.set(s.id,sprite);}else sprite=null;
      }
      sprite?.setPosition(s.x,s.y-7).setDepth(s.y+s.h/2+1).setScale(.88);
      const label=this.stationLabels.get(s.id);
      if(s.type==='stove'){
        const pot=s.pot,signature=JSON.stringify([pot.recipe,pot.count,pot.ready]);
        let visual=this.potSprites.get(s.id);
        if(visual?.getData('signature')!==signature){visual?.destroy();visual=drawPotContents(this,pot.recipe,pot.count,pot.ready).setData('signature',signature).setPosition(s.x,s.y-16).setDepth(s.y+s.h/2+2);this.potSprites.set(s.id,visual);}
        label.setText(pot.ready?'熟了 · 净盘装汤':pot.count===2?`烹煮 ${Math.max(0,Math.ceil(COOK_TIME-pot.progress))}秒`:`${pot.recipe==='tomato'?'番茄':pot.recipe==='onion'?'洋葱':'空锅'} ${pot.count}/2`).setColor(pot.ready?'#b16b32':'#466347');
        if(pot.count===2)this.bar(s.x,s.y+s.h/2-8,pot.ready?1:pot.progress/COOK_TIME,pot.ready?0xe2ad62:0x7ea68b);
      }else if(s.type==='board'){
        label.setText(s.item?.startsWith('chopped-')?'切好了 · 拿起':s.item==='tomato'||s.item==='onion'?'长按切菜':'切菜台');
        if(s.progress>0)this.bar(s.x,s.y+s.h/2-8,s.progress/CHOP_TIME,0x8da975);
      }else if(s.type==='sink'){
        label.setText(s.item==='dirty-plate'?'长按洗盘':s.item==='plate'?'洗好了 · 拿起':'水槽');
        if(s.progress>0)this.bar(s.x,s.y+s.h/2-8,s.progress/WASH_TIME,0x78adb0);
      }else if(s.type==='plates')label.setText(`净盘 × ${state.cleanPlates}`).setColor(state.cleanPlates?'#466347':'#b6644a');
      else if(s.type==='returns')label.setText(state.dirtyPlates?`脏盘 × ${state.dirtyPlates}`:state.plateReturns.length?'脏盘送回中':'脏盘回收');
    });
    if(this.plateSprites.length!==state.cleanPlates){
      this.plateSprites.forEach(p=>p.destroy());this.plateSprites=[];
      const s=state.stations.find(s=>s.type==='plates');
      for(let i=0;i<state.cleanPlates;i++)this.plateSprites.push(drawItem(this,'plate').setScale(.9).setPosition(s.x,s.y-3-i*5).setDepth(s.y+s.h/2+1+i));
    }
    if((this.returnSprite?.getData('count')||0)!==state.dirtyPlates){
      this.returnSprite?.destroy();this.returnSprite=null;
      if(state.dirtyPlates){const s=state.stations.find(s=>s.type==='returns');this.returnSprite=drawItem(this,'dirty-plate').setData('count',state.dirtyPlates).setScale(.9).setPosition(s.x,s.y-7).setDepth(s.y+s.h/2+1);}
    }
  }
}
try{
  new Phaser.Game({type:Phaser.CANVAS,parent:'game',width:1000,height:640,backgroundColor:'#e8dfc8',antialias:true,roundPixels:false,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{powerPreference:'low-power'},input:{keyboard:false},scene:[KitchenScene],banner:false});
}catch(error){$('loading').textContent='厨房暂时没能打开，请刷新页面再试一次。';console.error(error);}
