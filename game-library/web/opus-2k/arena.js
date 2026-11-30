import { createMatch, stepMatch, shotMeter, cancelMatchInput } from './match.js';
import { createCourt } from './court.js';
import { createInputs, controlsHelp } from './inputs.js';
import { createArenaSound } from './sound.js';
import { roster } from './roster.js';
import { photoCredits } from './faces/credits.js';

const teams = ['海港蓝鲸', '山城赤狐'];
const durations = [60, 120, 300, 720];
const storageKey = 'fullcourt.settings.v1';
const settings = { twoPlayer: false, quarterSeconds: 120, muted: false, camera: 'auto' };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) {
    settings.twoPlayer = saved.twoPlayer === true;
    settings.muted = saved.muted === true;
    if (['auto','follow','wide'].includes(saved.camera)) settings.camera=saved.camera;
    if (durations.includes(saved.quarterSeconds)) settings.quarterSeconds = saved.quarterSeconds;
  }
} catch { /* Storage can be unavailable in an embedded browser. */ }
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { /* Session preferences still apply. */ }
}

const app = document.getElementById('app');
const canvas = document.getElementById('court');
app.innerHTML = `
  <section id="hud" hidden aria-label="比赛信息">
    <div class="scoreboard" aria-label="记分牌">
      <div class="score-team"><span>蓝鲸</span><b class="score-num" id="home-score">0</b></div>
      <div class="score-team away"><span>赤狐</span><b class="score-num" id="away-score">0</b></div>
      <div class="score-time"><span class="period" id="period"></span><b class="game-clock" id="clock"></b>
        <b class="shot-clock" id="shot-clock" aria-label="进攻时间"></b></div>
    </div>
    <button type="button" class="pause-btn" data-action="pause">暂停 Ⅱ</button>
    <div class="call" id="call" role="status" hidden></div>
    <div class="player-tag" id="tag-0"><small></small><strong></strong><span class="energy" aria-label="体力"><i></i></span></div>
    <div class="away-tag" id="tag-1" hidden><small></small><strong></strong><span class="energy" aria-label="体力"><i></i></span></div>
    <div class="shot-box" id="shot-box" hidden>投篮时机<div class="shot-track"><i class="shot-target"></i><i class="shot-fill"></i></div></div>
  </section>
  <section id="menu" aria-label="比赛菜单">
    <div class="brand"><i class="brand-ball" aria-hidden="true"></i><span>城市篮球联赛</span></div>
    <div class="menu-inner" id="menu-inner"><p role="status">正在准备球馆…</p></div>
    <div class="footer"><span id="footer-info"></span><span id="footer-controls">方向键选择　回车或手柄 A 确认</span></div>
  </section>`;
const byId = id => document.getElementById(id);
const menu = byId('menu'), panel = byId('menu-inner');
const input = createInputs(), sound = createArenaSound();
sound.setMuted(settings.muted);
let court;
const brandButton = (id, label, primary = false) => `<button type="button" class="btn${primary ? ' primary' : ''}" data-action="${id}">${label}</button>`;
const option = (id, label, value) => `<button type="button" class="btn option" data-action="${id}"><span>${label}</span><strong>${value}</strong></button>`;
const teamFixture = '<div class="fixture"><span><b class="swatch"></b>海港蓝鲸</span><i aria-hidden="true"></i><span class="away"><b class="swatch"></b>山城赤狐</span></div>';
const modeLabel = () => settings.twoPlayer ? '本地双人对抗' : '单人对阵电脑';
const views={auto:'自动',follow:'球员跟拍',wide:'全场转播'};
const quarterName = n => n <= 4 ? ['第一节', '第二节', '第三节', '第四节'][n - 1] : '加时 ' + (n - 4);
const timeLabel = value => {
  const secs = Math.max(0, Math.ceil(value - 0.000001));
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
};
const preview = createMatch({ demo: true, seed: 23 });
let screen = 'home', backTo = 'home', match = null, canTwoPlayer = false;
let message = '', messageUntil = 0, heard = 0, lastBounce = -1, previousTime;
let notice = '', seatLabels = [];
const rosterViews = ['半身', '全身', '背面'];
let rosterId = 0, rosterView = 0;
function footer(text) { byId('footer-info').textContent = text; }
function buttons() { return [...panel.querySelectorAll('button')]; }
function focusButton(button) {
  if (!button) return;
  for (const el of buttons()) el.classList.toggle('selected', el === button);
  button.focus({ preventScroll: true });
}
function menuScreen(next, selected) {
  if (screen === 'playing' && next === 'paused') cancelMatchInput(match);
  if (next === 'roster' || screen === 'roster') sceneNeedsPaint = true;
  screen = next;
  document.body.dataset.duel = String(!!match?.twoPlayer);
  document.body.dataset.screen = screen;
  menu.hidden = next === 'playing';
  byId('hud').hidden = next !== 'playing';
  if (menu.hidden) { document.activeElement?.blur(); return; }
  byId('footer-controls').textContent = next === 'roster' ? '左右换人　上下选择　手柄 B 返回' : '方向键选择　回车或手柄 A 确认';
  const actions = entries => '<div class="menu-actions">' + entries.join('') + '</div>';
  switch (screen) {
    case 'home':
      panel.innerHTML = `<span class="category">全场五对五</span><h1>全场争锋</h1>${teamFixture}
        <p class="details">${modeLabel()}　·　四节，每节 ${settings.quarterSeconds / 60} 分钟</p>
        ${actions([brandButton('play','开始比赛',true),brandButton('settings','比赛设置'),brandButton('help','操作指南'),brandButton('roster','球员阵容')])}`;
      footer('全场赛　·　常规时间打平进入加时');
      break;
    case 'roster': {
      const p = roster[rosterId], away = rosterId >= 5;
      panel.innerHTML = `<div class="roster-card${away ? ' away' : ''}">
        <div class="roster-team"><b class="swatch"></b>${teams[Number(away)]}</div>
        <div class="roster-number" aria-label="${p.number} 号">${p.number}</div>
        <h2 class="roster-name">${p.name}</h2><p class="roster-full">${p.fullName}</p>
        <dl class="roster-bio"><div><dt>位置</dt><dd>${p.position}</dd></div><div><dt>身高</dt><dd>${Math.round(p.height*100)} 厘米</dd></div></dl>
        <div class="roster-nav">${brandButton('prev-player','上一位')}${brandButton('next-player','下一位')}</div>
        <div class="roster-tools">${brandButton('roster-view','视角 · '+rosterViews[rosterView])}${brandButton('credits','素材署名')}${brandButton('back','返回')}</div>
      </div>`;
      footer('球员阵容　' + (rosterId + 1) + ' / ' + roster.length);
      break;
    }
    case 'credits': {
      const player=roster[rosterId], credit=photoCredits[player.key];
      panel.innerHTML=`<h2>素材署名</h2><div class="credit-notes">
        <h3></h3><p class="credit-by"></p><p><a class="credit-title" target="_blank" rel="noopener noreferrer"></a> · <a class="credit-license" target="_blank" rel="noopener noreferrer"></a></p>
        <p class="credit-change"></p><p>人体基础网格来自 MakeHuman Community（CC0）。篮球动作来自卡内基梅隆大学动作捕捉资料库。木地板摄影纹理由 Dimitrios Savva 制作（CC0）。</p>
        </div>${actions([brandButton('back','返回球员阵容')])}`;
      panel.querySelector('h3').textContent=player.fullName+' · 面部参考';
      panel.querySelector('.credit-by').textContent='摄影　'+(credit.attribution||credit.author);
      const title=panel.querySelector('.credit-title'), license=panel.querySelector('.credit-license');
      title.textContent=credit.title; title.href=credit.filePage;
      license.textContent=credit.license==='Public domain'?'公有领域':credit.license; license.href=credit.licenseUrl;
      panel.querySelector('.credit-change').textContent=credit.changes;
      footer('球员阵容');
      break;
    }
    case 'settings':
      panel.innerHTML = `<span class="category">赛前准备</span><h2>比赛设置</h2><div class="settings">
        ${option('mode','对阵模式',modeLabel())}${option('length','每节时长',settings.quarterSeconds/60+' 分钟')}${option('camera','比赛镜头',views[settings.camera])}${option('sound','球馆音效',settings.muted?'关闭':'开启')}</div>
        <p class="help-note">${settings.twoPlayer ? '两支手柄分队对阵，也可用键盘控制主队、手柄控制客队。' : '你控制海港蓝鲸，队友自动跑位，山城赤狐由电脑控制。'}</p>
        ${actions([brandButton('back','返回主菜单')])}`;
      footer('左右调整选项');
      break;
    case 'help':
      panel.innerHTML = `<h2>操作指南</h2><div class="help-scroll"><table class="help-table"><thead>
        <tr><th>球场动作</th><th>键盘</th><th>标准手柄</th><th>手机／无线手柄</th></tr></thead><tbody>
        ${controlsHelp.map(k=>`<tr><td>${k.action}</td><td>${k.keyboard}</td><td>${k.pad}</td><td>${k.remote}</td></tr>`).join('')}</tbody></table></div>
        <p class="help-note">朝队友方向传球。按住投篮，在绿色区间松开；冲刺切入篮下可扣篮。防守时换人跟防，瞄准出手时机封盖。</p>
        ${actions([brandButton('back','返回')])}`;
      footer('蓝环标记主队玩家，橙环标记客队玩家');
      break;
    case 'paused':
      panel.innerHTML = `<span class="category">${quarterName(match.quarter)} · ${timeLabel(match.clock)}</span>
        <h2>比赛暂停</h2>${teamFixture}<p class="details">当前比分　${match.score[0]} 比 ${match.score[1]}</p>
        ${actions([brandButton('resume','继续比赛',true),brandButton('help','操作指南'),brandButton('quit','结束本场'),brandButton('roster','球员阵容')])}`;
      footer('暂停期间比赛时钟停止');
      break;
    case 'quit':
      panel.innerHTML = `<h2>结束本场比赛？</h2><p class="details">本场比分和进度将被清除。</p>
        ${actions([brandButton('back','保留比赛',true),brandButton('home','结束并返回')])}`;
      footer('比赛已暂停');
      break;
    case 'final': {
      const [a,b] = match.stats;
      const rows = [['投篮命中',a.fgm+'/'+a.fga,b.fgm+'/'+b.fga],['三分命中',a.threes,b.threes],
        ['助攻',a.assists,b.assists],['篮板',a.rebounds,b.rebounds],['抢断',a.steals,b.steals],['盖帽',a.blocks,b.blocks]];
      panel.innerHTML = `<span class="category">${quarterName(match.quarter)} · 终场</span><h2>${teams[match.score[0]>match.score[1]?0:1]}获胜</h2>
        <div class="final-score">${match.score[0]}　:　${match.score[1]}</div>
        <table class="help-table stat-table"><thead><tr><th>全场技术统计</th><th>海港蓝鲸</th><th>山城赤狐</th></tr></thead>
        <tbody>${rows.map(([stat,a,b])=>`<tr><td>${stat}</td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
        ${actions([brandButton('replay','再赛一场',true),brandButton('home','返回主菜单')])}`;
      footer(modeLabel());
      break;
    }
  }
  if (settings.twoPlayer && ['home','paused','settings'].includes(screen)) {
    const label = document.createElement('p');
    label.id = 'seat-list'; label.className = 'seat-list';
    panel.append(label); updateSeats();
  }
  const info = document.createElement('p');
  info.id = 'notice'; info.className = 'notice'; info.setAttribute('role','status');
  panel.append(info);
  info.textContent = notice;
  const available = buttons();
  focusButton(available.find(el => el.dataset.action === selected) || available[0]);
}
function updateSeats() {
  const label = byId('seat-list');
  if (label && seatLabels.length === 2) setText(label,'主队：'+seatLabels[0]+'　·　客队：'+seatLabels[1]);
}
function notify(text) {
  notice = text;
  const el = byId('notice');
  if (el) el.textContent = text;
}
function startMatch() {
  if (settings.twoPlayer && !canTwoPlayer) {
    notify('请连接手柄并按一个键加入，或在比赛设置中选择单人对战。');
    return;
  }
  match = createMatch({ quarterSeconds: settings.quarterSeconds, twoPlayer: settings.twoPlayer, seed: Date.now() });
  heard = 0; lastBounce = -1; message = ''; messageUntil = 0;
  sound.unlock().then(ok => { if (ok && screen === 'playing') sound.play('intro'); });
  menuScreen('playing');
}
function activate(action, direction = 1) {
  if (!court) return;
  notice = '';
  switch (action) {
    case 'play': case 'replay': startMatch(); break;
    case 'settings': menuScreen('settings'); break;
    case 'help': backTo = screen; menuScreen('help'); break;
    case 'roster':
      backTo = screen; rosterId = match?.controlled[0] ?? 0; rosterView = 0;
      menuScreen('roster','next-player'); break;
    case 'prev-player': case 'next-player': {
      const offset = action === 'next-player' ? 1 : -1;
      rosterId = (rosterId + offset + roster.length) % roster.length;
      menuScreen('roster',action); break;
    }
    case 'credits': menuScreen('credits'); break;
    case 'roster-view':
      rosterView = (rosterView + 1) % rosterViews.length;
      menuScreen('roster',action); break;
    case 'quit': menuScreen('quit'); break;
    case 'mode': settings.twoPlayer = !settings.twoPlayer; save(); menuScreen('settings',action); break;
    case 'length': {
      const index = (durations.indexOf(settings.quarterSeconds) + direction + durations.length) % durations.length;
      settings.quarterSeconds = durations[index]; save(); menuScreen('settings',action); break;
    }
    case 'camera': {
      const order=Object.keys(views);
      settings.camera=order[(order.indexOf(settings.camera)+direction+order.length)%order.length];
      save(); menuScreen('settings',action); break;
    }
    case 'sound': settings.muted = !settings.muted; sound.setMuted(settings.muted); sound.unlock(); save(); menuScreen('settings',action); break;
    case 'pause': if (screen === 'playing') menuScreen('paused'); break;
    case 'resume':
      if (match.twoPlayer && !canTwoPlayer) { notify('请重新连接客队手柄，再继续比赛。'); return; }
      menuScreen('playing'); break;
    case 'back':
      if (screen === 'help') menuScreen(backTo,'help');
      else if (screen === 'credits') menuScreen('roster','credits');
      else if (screen === 'roster') menuScreen(backTo,'roster');
      else if (screen === 'quit') menuScreen('paused','resume');
      else if (screen === 'paused') activate('resume');
      else if (screen === 'final') activate('home');
      else menuScreen('home','settings');
      break;
    case 'home': match = null; menuScreen('home'); break;
  }
}
app.addEventListener('click', e => {
  const button = e.target.closest('button[data-action]');
  if (button) activate(button.dataset.action);
});
panel.addEventListener('focusin', e => {
  for (const button of buttons()) button.classList.toggle('selected',button === e.target);
});
for (const event of ['pointerdown','keydown']) window.addEventListener(event, () => sound.unlock(), {once:true});
function navigate(keys) {
  if (keys.back && screen !== 'home') { activate('back'); return; }
  if (keys.start && ['home','paused','final'].includes(screen)) {
    activate(screen === 'paused' ? 'resume' : 'play'); return;
  }
  const available = buttons(), index = available.indexOf(document.activeElement);
  const current = available[Math.max(0,index)];
  if (!current) return;
  if (keys.confirm) { activate(current.dataset.action); return; }
  if (screen === 'roster' && (keys.left || keys.right)) {
    activate(keys.left ? 'prev-player' : 'next-player'); return;
  }
  if (screen === 'settings' && current.classList.contains('option') && (keys.left || keys.right)) {
    activate(current.dataset.action,keys.left?-1:1); return;
  }
  if (screen === 'help' && (keys.up || keys.down)) {
    panel.querySelector('.help-scroll').scrollBy(0,keys.up?-60:60); return;
  }
  const move = keys.down || keys.right ? 1 : keys.up || keys.left ? -1 : 0;
  if (move) focusButton(available[(index+move+available.length)%available.length]);
}
function setText(el, text) {
  const value = String(text);
  if (el.textContent !== value) el.textContent = value;
}
const scoreEl = [byId('home-score'),byId('away-score')];
const period = byId('period'), clock = byId('clock'), shotClock = byId('shot-clock'), call = byId('call');
const tags = [byId('tag-0'),byId('tag-1')].map(el=>({
  el, title:el.querySelector('small'), name:el.querySelector('strong'), energy:el.querySelector('i')
}));
const meterBox = byId('shot-box'), target = meterBox.querySelector('.shot-target'), fill = meterBox.querySelector('.shot-fill');
function updateHud() {
  for (let i=0;i<2;i++) {
    setText(scoreEl[i],match.score[i]);
    const p = match.players[match.controlled[i]], tag = tags[i];
    tag.el.hidden = !p;
    if (!p) continue;
    const attacking = match.possession === i;
    const arrow = court.attackArrow(match.attack[i]);
    setText(tag.title,(i === 0 ? '主队' : '客队')+' · '+(attacking ? '进攻 '+arrow : '防守'));
    setText(tag.name,p.number+' 号　'+p.name);
    tag.energy.style.transform = 'scaleX('+p.stamina.toFixed(2)+')';
  }
  setText(period,quarterName(match.quarter));
  setText(clock,timeLabel(match.clock));
  const seconds = Math.max(0,Math.ceil(match.shotClock-0.000001));
  setText(shotClock,seconds); shotClock.classList.toggle('urgent',seconds<=5);
  while (heard < match.sequence) {
    const event = match.events.find(e=>e.id>heard);
    if (!event) break;
    heard = event.id; message = event.text;
    const effect = {score:'score',miss:'rim',block:'board',period:'whistle',final:'whistle',violation:'whistle'}[event.type];
    if (effect) sound.play(effect);
    if (event.type === 'attempt' && match.controlled.includes(match.ball.flight?.fromId)) {
      const { quality, releaseError } = match.ball.flight;
      if (quality === 1) message += ' · 完美出手';
      else message += releaseError < 0 ? ' · 出手偏早' : ' · 出手偏晚';
    }
    messageUntil = match.elapsed + (event.type === 'pass' ? 1.1 : 2.2);
  }
  call.hidden = !message || match.elapsed>messageUntil; setText(call,message);
  const meter = shotMeter(match);
  meterBox.hidden = !meter.active;
  if (meter.active) {
    target.style.left = (100*(meter.ideal-.045))+'%'; target.style.width = '9%';
    fill.style.left = (meter.value*98)+'%';
  }
  const bounce = Math.floor(match.elapsed*7.8/Math.PI);
  if (match.phase === 'live' && match.ball.mode === 'held' && !meter.active && bounce !== lastBounce) sound.play('bounce');
  lastBounce = bounce;
}
function pauseForLoss() {
  if (screen !== 'playing') return;
  menuScreen('paused');
  notify('比赛已暂停，准备好后可以继续。');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseForLoss(); });
window.addEventListener('blur', pauseForLoss);
let sceneNeedsPaint = true;
window.addEventListener('resize', () => { sceneNeedsPaint = true; });
function frame(now) {
  const dt = Math.min(.15, Math.max(0,(now-(previousTime??now))/1000));
  previousTime = now;
  const playing = screen === 'playing';
  const controls = input.poll({ playing, twoPlayer: settings.twoPlayer, inMatch: !!match });
  canTwoPlayer = controls.canTwoPlayer;
  seatLabels = controls.seatLabels || [];
  if (!playing && settings.twoPlayer) updateSeats();
  if (playing) {
    if (controls.lost) pauseForLoss();
    else if (controls.menu.start) activate('pause');
    else {
      stepMatch(match,dt,court.worldInput(controls.players));
      updateHud();
      if (match.phase === 'final') menuScreen('final');
    }
  } else {
    navigate(controls.menu);
    if (!match && screen !== 'roster' && screen !== 'credits') {
      stepMatch(preview,dt);
      if (preview.phase === 'final') Object.assign(preview,createMatch({demo:true, seed:Date.now()}));
    }
  }
  // A paused match has no moving scene. Keep polling the controller without
  // re-drawing the same arena on every display refresh.
  if (screen === 'roster' || screen === 'credits') {
    if (sceneNeedsPaint) court.renderPortrait(rosterId,rosterView);
    sceneNeedsPaint = false;
  } else if (!match || playing || screen === 'playing' || sceneNeedsPaint) {
    court.render(match || preview,dt,settings.camera);
    sceneNeedsPaint = false;
  }
  requestAnimationFrame(frame);
}
// Read-only snapshots are also used by the browser's full-game input regression.
window.fullCourt = Object.freeze({ snapshot: () => match ? JSON.parse(JSON.stringify(match)) : null });
async function openArena() {
  // Both the club name and the number are baked into each jersey at startup.
  if (document.fonts) await Promise.allSettled([
    document.fonts.load('900 37px "Noto Sans SC"','海港蓝鲸山城赤狐'),
    document.fonts.load('900 124px "Barlow Condensed"','0123456789')
  ]);
  try { court=createCourt(canvas); await court.ready; }
  catch (error) {
    console.error(error);
    panel.innerHTML='<h2>球馆未能加载</h2><p>请使用支持 WebGL 2 的浏览器，并启用硬件加速后重新打开。</p>';
    return;
  }
  const requestedPlayer=new URLSearchParams(location.search).get('player');
  const index=roster.findIndex(p=>p.key===requestedPlayer);
  if (index>=0) { rosterId=index; menuScreen('roster','next-player'); }
  else menuScreen('home');
  requestAnimationFrame(frame);
}
openArena();
