import { create, step } from './model.js';
import { renderer } from './art.js';

const $ = id => document.getElementById(id);
$('instruction').textContent = '切好食材再煮汤。用净碗盛汤，送到出餐口。长按操作键洗碗。';
$('legend').textContent = '蓝队 WASD · E 拿放 · F 操作 · G 冲刺　｜　橙队方向键 · / 拿放 · . 操作 · , 冲刺　｜　手柄 A/B/X · 单人 Tab 或 Y 换人';
const controls = [
  { KeyW:'UP',KeyA:'LEFT',KeyS:'DOWN',KeyD:'RIGHT',KeyE:'A',KeyF:'B',KeyG:'X' },
  { ArrowUp:'UP',ArrowLeft:'LEFT',ArrowDown:'DOWN',ArrowRight:'RIGHT',Slash:'A',Period:'B',Comma:'X' },
];
const keyboard = [new Set(), new Set()];
const pads = [new Set(), new Set()];
const picks = [false,false];
const draw = renderer(document.querySelector('canvas'));
let state=create(), mode='menu', solo=true, seat=0, last=performance.now(), audio;
let padSeats=[];

function beep(frequency,duration) {
  if (!audio || audio.state !== 'running') return;
  const note=audio.createOscillator(), volume=audio.createGain(), now=audio.currentTime;
  note.frequency.value=frequency;
  volume.gain.setValueAtTime(.065,now);
  volume.gain.exponentialRampToValueAtTime(.001,now+duration);
  note.connect(volume).connect(audio.destination);
  note.start(); note.stop(now+duration);
}

function clearInput() {
  keyboard.forEach(keys=>keys.clear()); pads.forEach(keys=>keys.clear()); picks.fill(false);
}
function show(next) {
  mode=next;
  clearInput();
  if ($('modes').contains(document.activeElement)) document.activeElement.blur();
  [$('solo'),$('duo')].forEach(button=>button.removeAttribute('data-gamepad-selected'));
  $('overlay').hidden=next==='play';
  $('pause').disabled=next==='menu'||next==='end';
  $('pause').setAttribute('aria-label',next==='pause'?'继续':'暂停');
  $('pause').textContent=next==='pause'?'▶':'Ⅱ';
  $('modes').hidden=next==='play';
  $('heading').textContent=next==='end'?'已到码头':next==='pause'?'休息一下':'码头晚班';
  const stars=state.score>=450?3:state.score>=280?2:state.score>=140?1:0;
  $('summary').textContent=next==='end'
    ? `${'★'.repeat(stars)}${'☆'.repeat(3-stars)}　${state.score} 分 · 出餐 ${state.served} 份`
    : next==='pause'?'计时已暂停。':'在靠岸前，把热汤送到乘客手中。';
  $('solo').textContent=next==='pause'?'继续晚班':'单人切换';
  $('duo').textContent=next==='pause'?'重新开局':'双人同屏';
}
function start(one) {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if (Audio) {
    audio ||= new Audio();
    audio.resume().catch(()=>{});
  }
  state=create(); solo=one; seat=0;
  show('play'); beep(440,.12);
}
function pause() {
  if(mode==='play') show('pause');
  else if(mode==='pause') show('play');
}
$('solo').onclick=()=>mode==='pause'?pause():start(true);
$('duo').onclick=()=>start(mode==='pause'?solo:false);
$('pause').onclick=pause;
function swap() {
  keyboard.forEach(keys=>keys.clear());
  picks.fill(false); seat=1-seat;
}
function menuKey(key) {
  if (mode==='play') return false;
  const options=[$('solo'),$('duo')];
  const focused=options.indexOf(document.activeElement);
  const current=focused<0?(mode==='pause'||padSeats.length<2?0:1):focused;
  const direction=key==='LEFT'||key==='UP'?-1:key==='RIGHT'||key==='DOWN'?1:0;
  if (direction) {
    const selected=options[(current+direction+options.length)%options.length];
    options.forEach(button=>button.toggleAttribute('data-gamepad-selected',button===selected));
    selected.focus();
    return true;
  }
  if (key==='A'||key==='START') { options[current].click(); return true; }
  if (key==='B'&&mode==='pause') { pause(); return true; }
  return false;
}
function key(event,down) {
  if(event.altKey||event.metaKey||event.ctrlKey) return;
  if(event.code==='Escape' && down && !event.repeat) pause();
  if(mode!=='play') return;
  if(event.code==='Tab'&&solo) {
    event.preventDefault();
    if(down&&!event.repeat) swap();
    return;
  }
  controls.forEach((layout,index)=>{
    const action=layout[event.code];
    if(!action) return;
    event.preventDefault();
    if(down) keyboard[index].add(action);
    else keyboard[index].delete(action);
    if(down&&!event.repeat&&action==='A') picks[solo?seat:index]=true;
  });
}
addEventListener('keydown',e=>key(e,true));
addEventListener('keyup',e=>key(e,false));
addEventListener('blur',()=>{ if(mode==='play') show('pause'); clearInput(); });
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play') show('pause');});
window.PlayLinkGamepad?.connect({
  onPlayers(players) {
    const next=players.slice(0,2).map(p=>p.id);
    if(next.join()!==padSeats.join()) pads.forEach(keys=>keys.clear());
    padSeats=next;
  },
  onInput({id,key,pressed}) {
    const index=padSeats.indexOf(id);
    if(index<0) return;
    if(pressed&&menuKey(key)) return;
    if(pressed&&key==='START') {
      pause();
      return;
    }
    if(mode!=='play') return;
    if(pressed&&key==='Y'&&solo) { swap(); return; }
    if(pressed) pads[index].add(key);
    else pads[index].delete(key);
    if(pressed&&key==='A') picks[solo?seat:index]=true;
  },
});
show('menu');

function frame(now) {
  const dt=Math.min(.05,(now-last)/1000);
  last=now;
  if(mode==='play') {
    const previous=state.served;
    step(state,dt,state.chefs.map((_,i)=>{
      const sources=solo?(i===seat?[...keyboard,...pads]:[]):[keyboard[i],pads[i]];
      const has=key=>sources.some(keys=>keys.has(key));
      return {x:Number(has('RIGHT'))-Number(has('LEFT')),y:Number(has('DOWN'))-Number(has('UP')),
        pick:picks[i],work:has('B'),rush:has('X')};
    }));
    picks.fill(false);
    if(state.served>previous) beep(720,.24);
    if(state.time<=0) { beep(260,.4); show('end'); }
  }
  draw(state,now,solo,seat);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
