import {createSound} from './sound.js';
import {createControls} from './controls.js';
import {createWorld} from './world.js';
import {action, createRun, nearest, step, RECIPES, ROLES, NIGHT_GOAL, WORLD_RADIUS} from './simulation.js';

const el = id => document.getElementById(id);
const controls = createControls();
const sound = createSound();
for (const event of ['pointerdown','keydown']) addEventListener(event, () => sound.unlock(), {once:true,capture:true});
const game = el('game'), canvas = el('world'), menu = el('menu'), panel = el('panel');
const difficulties = {
  easy: ['闲游', '兽群较弱，适合初次守火。'],
  normal: ['标准', '日间备战，入夜迎敌。'],
  hard: ['梦魇', '兽群更强，营地更难守住。'],
};
const supplies = {wood:'木材', stone:'石料', berries:'浆果'};
let difficulty = 'normal', role = 'warden', page = 'title', previousPage;
let controllerType = '';
let run, world, destination, mouseHeld = false, guard = false, lastNotice = -1, noticeUntil = 0;
let lastTime = 0, lastHud = -1, waitForActRelease = false;
const button = (id, label, desc = '', cls = '') =>
  '<button class="' + cls + '" data-action="' + id + '"><b>' + label + '</b>' +
  (desc ? '<small>' + desc + '</small>' : '') + '</button>';
const primary = (id, label) => button(id, label, '', 'primary');
const backButton = () => button('back', '返回', '', 'text-action');
const options = choices => '<div class="options">' + choices.join('') + '</div>';
const help = '<p>白天收集木材、石料和浆果，搭起箭塔与圣堂。守住营火，直到第五夜结束。</p>' +
  '<p>方向键 / WASD / 左摇杆移动。按住空格或手柄 A 连续采集、添柴和攻击。鼠标点击地面可前往，点选目标可互动。</p>' +
  '<p>B 建造，C 制作，I 行囊。手柄依次使用 B、X、Y。Q / E 或肩键转动视角，R 释放技能。行囊可使用物品、转向和提前入夜。</p>' +
  '<p>方向键选择，A 或回车确认，Esc / START 暂停。</p>';
function setPage(next, focus) {
  page = next;
  destination = null;
  mouseHeld = false;
  const title = ['title','heroes','title-help'].includes(next);
  el('title-screen').hidden = !title;
  el('hud').hidden = title;
  el('overlay').hidden = title || next === 'play';
  sound.setActive(next === 'play');
  controls.setPlaying(next === 'play');
  if (next === 'play') {
    // Menu confirmation shares the gather/attack button on nine-key controllers.
    waitForActRelease = true;
    document.activeElement?.blur();
    return;
  }
  let html, container = title ? menu : panel;
  if (next === 'title') {
    html = '<h2>选择难度</h2>' + options(Object.entries(difficulties).map(([key,[label,desc]]) =>
      button(key,label,desc,key === difficulty ? 'chosen' : ''))) +
      primary('heroes','选择英雄') + button('help','操作说明','','text-action');
    focus ??= 'heroes';
  } else if (next === 'heroes') {
    html = '<h2>选择英雄</h2>' + options(Object.entries(ROLES).map(([key,r]) =>
      button(key,r.label,r.description,key === role ? 'chosen' : ''))) + primary('begin','开始守夜') + backButton();
    focus ??= 'begin';
  } else if (next === 'title-help' || next === 'help') {
    html = '<h2 id="panel-title">操作说明</h2>' + help + backButton();
  } else {
    const names = {pause:'暂停守夜',build:'营地建造',craft:'野外制作',bag:'荒野行囊',end:run.notice};
    html = '<h2 id="panel-title">' + names[next] + '</h2>';
    if (next === 'pause') html += primary('resume','继续守夜') + options([button('help','操作说明'),button('exit','返回主菜单')]);
    if (next === 'end') html += '<p>第 ' + run.day + ' 夜 · 击退 ' + run.kills + ' 名敌人</p>' + primary('begin','再次守夜') + button('exit','返回主菜单');
    if (next === 'build' || next === 'craft') {
      const keys = next === 'build' ? ['tower','shrine','wall'] : ['salve','torch'];
      html += '<p>' + (next === 'build' ? '在角色面前的空地搭建。' : '利用林间采集的材料准备补给。') + '</p>' + options(keys.map(key => {
        const recipe = RECIPES[key];
        const cost = Object.entries(recipe.cost).map(([k,v]) => supplies[k] + ' ' + run.inventory[k] + '/' + v).join(' · ');
        return button(key, recipe.label + '　' + cost, recipe.description);
      })) + backButton();
    }
    if (next === 'bag') {
      html += '<p>' + ROLES[role].label + ' · 等级 ' + run.player.level + '　经验 ' + run.player.xp + '/' + run.player.xpNext + '</p>' +
        '<div class="compact">' + [
          button('eat','浆果 ×' + run.inventory.berries),button('heal','药膏 ×' + run.inventory.salve),
          button('equipTorch','火把 ×' + run.inventory.torch),button('skill', ROLES[role].skill),
          button('turnLeft','视角向左'),button('turnRight','视角向右'),button('guard',guard ? '解除格挡' : '格挡架势'),
          run.phase === 'day' ? button('night','提前入夜') : '',
        ].join('') + '</div>' + backButton();
    }
    html += '<p id="feedback" role="status" hidden></p>';
  }
  container.innerHTML = html;
  const selected = container.querySelector('[data-action="' + focus + '"]') || container.querySelector('button');
  selected?.focus({preventScroll:true});
}
function goBack() {
  if (page === 'title') return;
  if (page === 'end') return setPage('title');
  if (page === 'help') return setPage(previousPage || 'pause');
  if (page === 'heroes' || page === 'title-help') return setPage('title');
  setPage('play');
}
function begin() {
  if (!world) {
    try { world = createWorld(canvas); }
    catch (err) {
      console.error(err);
      menu.innerHTML = '<h2>无法启动 3D 场景</h2><p>请在支持 WebGL 2 的浏览器或电视 WebView 中运行。</p>' + backButton();
      return;
    }
  }
  run = createRun(Date.now(), {role, difficulty});
  guard = false;
  lastNotice = -1;
  lastHud = -1;
  setPage('play');
  world.render(run, 0);
  updateHUD(performance.now());
}
function choose(id) {
  sound.unlock();
  sound.menu();
  if (page === 'title' && Object.hasOwn(difficulties,id)) { difficulty = id; return setPage('title', id); }
  if (page === 'heroes' && Object.hasOwn(ROLES,id)) { role = id; return setPage('heroes', id); }
  switch (id) {
    case 'begin': return begin();
    case 'back': return goBack();
    case 'heroes': case 'pause': case 'bag': case 'build': case 'craft': return setPage(id);
    case 'help': previousPage = page; return setPage(page === 'title' ? 'title-help' : 'help');
    case 'resume': return setPage('play');
    case 'exit': return setPage('title');
    case 'turnLeft': case 'turnRight': world.rotate((id === 'turnLeft' ? -1 : 1) * Math.PI / 4); return setPage('play');
    case 'guard': guard = !guard; return setPage('play');
  }
  if (!run) return;
  const result = action(run,id);
  if (page !== 'play' && result.ok) setPage('play');
  else if (page !== 'play' && result.message) {
    el('feedback').hidden = false;
    el('feedback').textContent = result.message;
  }
  updateHUD(performance.now());
}
game.addEventListener('click', event => {
  const target = event.target.closest('button[data-action]');
  if (target) choose(target.dataset.action);
});
function navigate(input) {
  if ((input.back || input.pause) && !input.start) return goBack();
  if (input.pause && page === 'pause') return goBack();
  const container = el('title-screen').hidden ? panel : menu;
  const buttons = [...container.querySelectorAll('button')];
  const delta = input.menuX || input.menuY;
  if (delta && buttons.length) {
    const index = buttons.indexOf(document.activeElement);
    buttons[(index + delta + buttons.length) % buttons.length].focus();
  }
  if (input.confirm || input.start) (container.contains(document.activeElement) ? document.activeElement : buttons[0])?.click();
}
function selectDestination(event) {
  const point = world.pick(event.clientX, event.clientY);
  if (!point) return;
  let target, radius = 1.8;
  for (const o of [...run.enemies, ...run.nodes, run.fire]) {
    const distance = Math.hypot(o.x - point.x, o.z - point.z);
    if (distance < radius) { radius = distance; target = o; }
  }
  destination = {point, target};
}
canvas.addEventListener('pointerdown', event => {
  if (page !== 'play' || event.button !== 0) return;
  mouseHeld = true;
  canvas.setPointerCapture(event.pointerId);
  selectDestination(event);
});
canvas.addEventListener('pointermove', event => { if (mouseHeld && page === 'play') selectDestination(event); });
canvas.addEventListener('pointerup', () => { mouseHeld = false; });
canvas.addEventListener('pointercancel', () => { mouseHeld = false; destination = null; });
function play(input, dt) {
  if (input.cancelled || input.pause) return setPage('pause');
  for (const key of ['build','craft','bag']) if (input[key]) return setPage(key);
  if (input.turn) world.rotate(input.turn * dt * 1.9);
  if (input.guard) guard = !guard;
  for (const [flag,cmd] of [['night','night'],['skill','skill'],['food','eat'],['heal','heal'],['torch','equipTorch']]) {
    if (input[flag]) action(run,cmd);
  }
  const item = ['eat','heal','equipTorch'][input.slot-1];
  if (item) action(run,item);
  let vector = world.movement(input.x,input.y);
  let targetId;
  if (input.x || input.y || input.act) destination = null;
  if (destination) {
    const t = destination.target || destination.point;
    const dx = t.x - run.player.x, dz = t.z - run.player.z, dist = Math.hypot(dx,dz);
    if (dist > (destination.target ? 2.6 : .3)) vector = {x:dx/dist,z:dz/dist};
    else if (destination.target) {
      targetId = t.id;
      if (!mouseHeld) { action(run,'interact',targetId); destination = null; }
    } else destination = null;
  }
  if (!input.act) waitForActRelease = false;
  step(run,dt,{...vector, act:(input.act && !waitForActRelease) || (!!targetId && mouseHeld), targetId, guard});
  sound.update(run,dt);
  world.render(run,dt);
  if (run.phase === 'won' || run.phase === 'lost') setPage('end');
}
const map = el('map').getContext('2d');
function drawMap() {
  const r = 70, middle = 74;
  map.clearRect(0,0,148,148);
  map.fillStyle = run.phase === 'night' ? '#1c2930' : '#3b4a36';
  map.beginPath(); map.arc(middle,middle,r,0,Math.PI*2); map.fill();
  function dot(obj,color,size) {
    map.fillStyle = color;
    map.fillRect(middle + obj.x*r/WORLD_RADIUS-size/2,middle + obj.z*r/WORLD_RADIUS-size/2,size,size);
  }
  for(const node of run.nodes) dot(node,'#889171',2);
  for(const b of run.structures) dot(b,'#d5b88a',4);
  for(const e of run.enemies) dot(e,'#e9765c',4);
  dot(run.fire,'#ffaa4a',7); dot(run.player,'#fffbdb',5);
}
function updateHUD(now) {
  for (const key of Object.keys(supplies)) el('resource-'+key).textContent = run.inventory[key];
  const day = run.phase === 'day', p = run.player;
  el('phase').textContent = '第 ' + run.day + (day ? ' 日' : ' 夜') + ' / ' + NIGHT_GOAL;
  el('clock').textContent = day ? Math.ceil(run.timeLeft) + ' 秒入夜' : '兽群 ' + (run.waveRemaining + run.enemies.length);
  const boss = run.enemies.find(e => e.kind === 'nightlord');
  el('goal-text').textContent = boss ? '林魇之王　' + Math.ceil(boss.hp) + '/' + boss.maxHp + (boss.enraged ? ' · 狂怒' : '') :
    !day ? '击退兽群，为营火添柴。' : run.structures.some(b => b.kind === 'tower') ?
      '采集补给，准备守住第 ' + run.day + ' 夜。' : '架起第一座箭塔　木材 ' + Math.min(5,run.inventory.wood) + '/5 · 石料 ' + Math.min(3,run.inventory.stone) + '/3';
  el('fire-value').textContent = Math.ceil(run.fire.hp) + ' / ' + run.fire.maxHp;
  el('fire-bar').value = run.fire.hp / run.fire.maxHp * 100;
  el('ranger-status').textContent = ROLES[role].label + '　Lv.' + p.level + '　' + Math.ceil(p.hp) + '/' + p.maxHp;
  el('hp-bar').value = p.hp / p.maxHp * 100;
  const target = nearest(run);
  el('hint').textContent = (guard ? '格挡中　' : '') + (target ? target.label + '　空格 / A' : '');
  el('skill').textContent = ROLES[role].skill + (p.skillCooldown > 0 ? ' ' + Math.ceil(p.skillCooldown) + 's' : controllerType === 'pad' ? '　RT' : controllerType ? '　行囊' : '　R');
  el('call-night').hidden = !day;
  if (lastNotice !== run.noticeId) { lastNotice = run.noticeId; noticeUntil = now + 2000; }
  el('notice').textContent = now < noticeUntil ? run.notice : '';
  drawMap();
}
function frame(now) {
  const dt = Math.min(.15,Math.max(0,(now-lastTime)/1000));
  lastTime = now;
  const input = controls.read();
  if (controllerType !== input.controller) {
    controllerType = input.controller;
    for (const [action, key, pad] of [['build','B','B'],['craft','C','X'],['bag','I','Y'],['night','N','行囊']]) {
      el('hud').querySelector('[data-action="' + action + '"] kbd').textContent = controllerType ? pad : key;
    }
  }
  if (page === 'play') {
    play(input,dt);
    if (now - lastHud > 100 || lastHud < 0) { updateHUD(now); lastHud = now; }
  } else if (!input.cancelled) navigate(input);
  requestAnimationFrame(frame);
}
setPage('title');
requestAnimationFrame(frame);
