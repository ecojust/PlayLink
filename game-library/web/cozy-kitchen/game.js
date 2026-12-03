import { createState, step, targetFor, interact, actionLabel, ITEM_NAMES } from './model.js';
import { drawKitchen, createChef, drawItem } from './art.js';
const $ = id => document.getElementById(id);
const pressed = new Set();
let state = createState(), paused = false, scene, lastUi = '';
const movementKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyE','Space'];
const colors = [0x4f917d, 0xd68971];
function message(text) { $('message').textContent = text; }
function updateUi() {
  const signature = JSON.stringify([state.tasks, state.players.map(p=>p.held)]);
  if (signature === lastUi) return;
  lastUi = signature;
  let completed = 0;
  ['move','pickup','place'].forEach((task, i) => {
    const done=state.tasks[task];
    $('task-'+task).classList.toggle('done',done);
    $('task-'+task).querySelector('.task-check').textContent=done?'✓':String(i+1);
    if(done) completed++;
  });
  $('progress-count').textContent=`${completed} / 3`;
  $('practice-note').textContent=completed===3?'✦ 热身完成！和搭档自由练习吧。':'✦ 慢慢来，这一轮没有倒计时。';
  state.players.forEach((p,i)=>$('held-'+i).textContent=p.held?ITEM_NAMES[p.held]:'空手');
}
function setPaused(value, reason) {
  if(!scene) return;
  paused=value; pressed.clear();
  $('pause-overlay').hidden=!paused;
  $('pause').setAttribute('aria-label', paused?'继续游戏':'暂停游戏');
  $('pause').title=paused?'继续（Esc）':'暂停（Esc）';
  $('pause').innerHTML=paused?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg>':'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  $('pause-reason').textContent=reason||'你的食材和搭档都在原地等你。';
  (paused?$('resume'):$('stage')).focus({preventScroll:true});
}
function reset() {
  state=createState(); lastUi=''; pressed.clear();
  setPaused(false); updateUi();
  message('厨房已重置。新的默契，从第一颗番茄开始。');
}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
  if(event.code==='Escape'&&!event.repeat) {event.preventDefault();setPaused(!paused);return;}
  if(!movementKeys.includes(event.code)) return;
  if(event.code==='Space'&&event.target.closest('button')) return;
  event.preventDefault();
  if(paused||!scene) return;
  pressed.add(event.code);
  if(!event.repeat&&(event.code==='KeyE'||event.code==='Space')) {
    const index=event.code==='KeyE'?0:1;
    message(`${index+1}P · ${interact(state,index)}`); updateUi();
  }
});
window.addEventListener('keyup',event=>pressed.delete(event.code));
window.addEventListener('blur',()=>{pressed.clear();if(scene&&!paused)setPaused(true,'窗口失去焦点，厨房已自动暂停。');});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pressed.clear();if(scene&&!paused)setPaused(true,'你离开了页面，厨房已自动暂停。');}});
$('pause').addEventListener('click',()=>setPaused(!paused));
$('resume').addEventListener('click',()=>setPaused(false));
$('restart').addEventListener('click',reset);
$('stage').addEventListener('pointerdown',()=>{if(!paused)$('stage').focus({preventScroll:true});});
$('fullscreen').addEventListener('click',async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.querySelector('.game-card').requestFullscreen();
    if(!paused) $('stage').focus({preventScroll:true});
  } catch {message('当前浏览器不支持全屏，仍可在此页面正常游玩。');}
});
class KitchenScene extends Phaser.Scene {
  constructor(){super('Kitchen');}
  create(){
    scene=this; drawKitchen(this,state.stations);
    this.chefs=state.players.map((p,i)=>createChef(this,i));
    this.heldSprites=[null,null]; this.stationSprites=new Map();
    this.focusRings=this.add.graphics().setDepth(800);
    this.playerTags=state.players.map((p,i)=>this.add.text(0,0,`${i+1}P`,{fontFamily:'Arial, sans-serif',fontSize:'12px',fontStyle:'bold',color:i===0?'#396e5e':'#a55d48',backgroundColor:i===0?'#e5f2dc':'#fae7d7',padding:{x:7,y:4}}).setOrigin(.5,0).setDepth(900));
    this.hints=state.players.map((p,i)=>this.add.text(0,0,'',{fontFamily:'"Microsoft YaHei", "Noto Sans CJK SC", sans-serif',fontSize:'13px',color:'#fffdf1',backgroundColor:i===0?'#315f51':'#a96e55',padding:{x:12,y:8}}).setOrigin(.5,1).setDepth(1000));
    this.add.text(500,610,'走近工位  ·  面向台面  ·  按键拿放', {fontFamily:'"Microsoft YaHei", sans-serif',fontSize:'13px',color:'#8c8e6d',letterSpacing:2}).setOrigin(.5).setDepth(100);
    $('loading').hidden=true; updateUi(); this.renderState(0); $('stage').focus({preventScroll:true});
    // Read-only diagnostics for repeatable QA. No game state mutator is exposed.
    window.kitchenDebug = Object.freeze({snapshot:()=>JSON.parse(JSON.stringify({ ...state, paused, targets:state.players.map((_,i)=>targetFor(state,i)?.id||null) }))});
  }
  update(time,delta){
    if(!paused){
      const axis=(positive,negative)=>Number(pressed.has(positive))-Number(pressed.has(negative));
      step(state,delta/1000,[{x:axis('KeyD','KeyA'),y:axis('KeyS','KeyW')},{x:axis('ArrowRight','ArrowLeft'),y:axis('ArrowDown','ArrowUp')}]); updateUi();
    }
    this.renderState(time);
  }
  renderState(time){
    this.focusRings.clear();
    state.players.forEach((p,i)=>{
      const moving=!paused && (i===0?['KeyW','KeyA','KeyS','KeyD']:['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']).some(k=>pressed.has(k));
      const bob=moving?Math.sin(time/80)*2:0;
      this.chefs[i].setPosition(p.x,p.y+bob).setDepth(p.y+2).setFacing(p.facing.x,p.facing.y);
      this.chefs[i].setRotation(moving?Math.sin(time/100)*0.035:0);
      this.playerTags[i].setPosition(p.x,p.y+11);
      if(this.heldSprites[i]?.getData('kind')!==p.held){
        this.heldSprites[i]?.destroy();this.heldSprites[i]=p.held?drawItem(this,p.held).setData('kind',p.held):null;
      }
      this.heldSprites[i]?.setPosition(p.x+18,p.y-32+bob).setDepth(p.y+3).setScale(.82);
      const target=targetFor(state,i); this.hints[i].setVisible(!!target&&!paused);
      if(target&&!paused){
        this.focusRings.lineStyle(3,colors[i],.85);
        this.focusRings.strokeRoundedRect(target.x-target.w/2-3,target.y-target.h/2-3,target.w+6,target.h+6,8);
        const shared=i===1&&targetFor(state,0)?.id===target.id;
        this.hints[i].setText(`${i===0?'E':'空格'}  ·  ${actionLabel(state,i)}`).setPosition(Math.max(125,Math.min(875,target.x)),target.y-target.h/2-12-(shared?39:0));
      }
    });
    state.stations.forEach(s=>{
      let sprite=this.stationSprites.get(s.id);
      if(sprite?.getData('kind')!==s.item){
        sprite?.destroy();this.stationSprites.delete(s.id);
        if(s.item){sprite=drawItem(this,s.item).setData('kind',s.item);this.stationSprites.set(s.id,sprite);}else sprite=null;
      }
      sprite?.setPosition(s.x,s.y-7).setDepth(s.y+s.h/2+1).setScale(.88);
    });
  }
}
try{
  new Phaser.Game({type:Phaser.CANVAS,parent:'game',width:1000,height:640,backgroundColor:'#e8dfc8',antialias:true,roundPixels:false,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{powerPreference:'low-power'},input:{keyboard:false},scene:[KitchenScene],banner:false});
}catch(error){$('loading').textContent='厨房暂时没能打开，请刷新页面再试一次。';console.error(error);}
