import { makeScene } from './scene.js';
import { advance, atHome, nearby, newRun, supplies } from './route.js';

let hostInfo = getHostInfo();
const byId = id => document.getElementById(id);
const canvas = byId('world');
const menu = byId('menu');
const hud = document.querySelector('.hud');
const start = byId('start');
const hint = byId('hint');
const touch = byId('touch');
const connection = byId('connection');
const pairing = byId('pairing');
const pauseButton = byId('pause');
const title = '针脚小径';
const story = '雨夜掀开了屋顶的一角。天黑前，去缝纫桌上借回三件材料。';
const useKey = 'E / B 或触屏';

const tags = supplies.map(item => {
  const tag = document.createElement('span');
  tag.className = 'supply';
  tag.textContent = item.zh;
  byId('supplies').append(tag);
  return tag;
});

function getHostInfo() {
  try { return JSON.parse(window.PureGameHost?.getInfo() || '{}'); }
  catch { return {}; }
}
const keyboard = new Set();
const pad = new Set();
const nativeKeys = new Set();
const touches = new Map();
let selectedPad = null;
let currentPad = null;
let pendingJump = false;
let lastPrompt = '';
let mode = 'title';
let scene;
let player;

function clearInput() {
  keyboard.clear();
  pad.clear();
  nativeKeys.clear();
  touches.clear();
  pendingJump = false;
}

function refreshConnection() {
  const name = currentPad && {
    phone: '手机',
    wifi: 'Wi-Fi 手柄',
    gamepad: '无线手柄',
  }[currentPad.transport] || (currentPad ? '手柄' : '');
  connection.textContent = currentPad && mode === 'playing' ? '玩家一 · ' + name : '';
  const qr = hostInfo.qr;
  const url = hostInfo.url;
  const port = Math.max(0, hostInfo.wifiController?.port || 0);
  const addresses = Array.isArray(hostInfo.addresses) ? hostInfo.addresses : [];
  pairing.replaceChildren();
  pairing.hidden = !(qr || url || port || currentPad);
  if (typeof qr === 'string' && qr) {
    const image = document.createElement('img');
    image.src = qr.startsWith('data:image/') ? qr : 'data:image/png;base64,' + qr;
    image.alt = '手机手柄二维码';
    pairing.append(image);
  }
  for (const line of [url && '手机房间 ' + url,
    port && '无线手柄 TCP ' + (addresses[0] ? addresses[0] + ':' : '') + port,
    currentPad && ['玩家一', name, currentPad.controllerId].filter(Boolean).join(' · ')]) {
    if (!line) continue;
    const row = document.createElement('div');
    row.textContent = line;
    pairing.append(row);
  }
}

function setMode(next) {
  mode = next;
  document.body.dataset.mode = next;
  clearInput();
  menu.hidden = next === 'playing';
  hud.hidden = next === 'title';
  pauseButton.hidden = next !== 'playing';
  touch.hidden = next !== 'playing';
  hint.hidden = true;
  lastPrompt = '';
  refreshConnection();
  if (next === 'playing') {
    document.activeElement?.blur();
    return;
  }
  byId('chapter').textContent = next === 'won' ? '屋顶修好了' : '缝纫桌下';
  byId('title').textContent = next === 'paused' ? '歇一歇' : title;
  byId('story').textContent = next === 'won' ? '纽扣压住了边角，棉线缝牢了补丁。今晚可以安心听雨了。' :
    next === 'paused' ? '借到的材料都还在背包里。' : story;
  start.textContent = next === 'paused' ? '继续探险' : next === 'won' ? '再走一次' : '开始借物';
  start.focus({ preventScroll: true });
}

function act() {
  if (mode === 'title' || mode === 'won') player = newRun(scene.surface);
  if (mode === 'playing') {
    setMode('paused');
    return;
  }
  setMode('playing');
  updateHud();
}

function use() {
  if (mode !== 'playing') return;
  const item = nearby(player);
  if (item) {
    player.found.add(item.id);
    updateHud();
  } else if (atHome(player) && player.found.size === supplies.length) {
    setMode('won');
  }
}

function updateHud() {
  const objective = player.found.size === supplies.length ? '回到小屋 · 修补屋顶' :
    `借回屋顶材料 · ${player.found.size}/3`;
  byId('mission').textContent = objective;
  tags.forEach((tag, i) => tag.toggleAttribute('data-found', player.found.has(supplies[i].id)));
}

function prompt() {
  const item = nearby(player);
  let message = item ? '借取' + item.zh + ' · ' + useKey : '';
  if (!message && atHome(player)) message = player.found.size === supplies.length ?
    `修补屋顶 · ${useKey}` :
    '沿拼布往右走，跳上纽扣和线轴。';
  if (message === lastPrompt) return;
  lastPrompt = message;
  hint.hidden = !message;
  hint.textContent = message;
}

function action(key) {
  if (!scene || start.disabled) return;
  if (key === 'START' || (key === 'A' && mode !== 'playing')) act();
  else if (key === 'A') pendingJump = true;
  else if (key === 'B') use();
}

const codeKeys = {
  ArrowLeft:'LEFT', KeyA:'LEFT', ArrowRight:'RIGHT', KeyD:'RIGHT',
  ArrowUp:'UP', KeyW:'UP', ArrowDown:'DOWN', KeyS:'DOWN',
  Space:'A', KeyE:'B', Escape:'START', Enter:'START',
};
window.addEventListener('keydown', event => {
  const key = codeKeys[event.code];
  if (!key || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target === start && (event.code === 'Space' || event.code === 'Enter')) {
    if (event.repeat) event.preventDefault();
    return;
  }
  event.preventDefault();
  keyboard.add(event.code);
  if (!event.repeat) action(key);
});
window.addEventListener('keyup', event => keyboard.delete(event.code));
function suspend() {
  clearInput();
  if (mode === 'playing') setMode('paused');
}
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
start.addEventListener('click', act);
pauseButton.addEventListener('click', act);
for (const button of touch.querySelectorAll('button')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, button.dataset.key);
    action(button.dataset.key);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, e => touches.delete(e.pointerId));
  }
}

function updateRoom(info) {
  hostInfo = info;
  refreshConnection();
}
if (window.PureGameHost) {
  const controls = {
    ArrowLeft:'LEFT', ArrowRight:'RIGHT', ArrowUp:'UP', ArrowDown:'DOWN',
    Enter:'A', b:'B', Start:'START', p:'START',
  };
  window.PureGame = {
    roomInfo: updateRoom,
    networkChanged(info) {
      suspend();
      updateRoom(info);
    },
    focus(focused) { if (!focused) suspend(); },
    suspend(active) { if (active) suspend(); },
    key(code, pressed) {
      const key = controls[code];
      if (!key) return;
      if (pressed) {
        if (nativeKeys.has(key)) return;
        nativeKeys.add(key);
        action(key);
      } else nativeKeys.delete(key);
    },
  };
}

const padId = info => info.transport + ':' + info.id + ':' + info.controllerId;
window.PlayLinkGamepad?.connect({
  onInput(input) {
    if (padId(input) !== selectedPad) return;
    if (input.pressed) {
      pad.add(input.key);
      action(input.key);
    } else pad.delete(input.key);
  },
  onPlayers(players) {
    const active = players.find(info => padId(info) === selectedPad);
    if (!active && selectedPad) suspend();
    currentPad = active || players[0] || null;
    selectedPad = currentPad ? padId(currentPad) : null;
    refreshConnection();
  },
});

function held(key) {
  return pad.has(key) || nativeKeys.has(key) || [...keyboard].some(code => codeKeys[code] === key) || [...touches.values()].includes(key);
}
function frame(now) {
  const dt = Math.min(.1, (now - frame.last) / 1000);
  frame.last = now;
  let moving = false;
  if (mode === 'playing') {
    const x = Number(held('RIGHT')) - Number(held('LEFT'));
    const z = Number(held('DOWN')) - Number(held('UP'));
    const steps = Math.max(1, Math.ceil(dt / (1/90)));
    const previousX = player.x, previousZ = player.z;
    for (let step=0; step<steps; step++) {
      advance(player, { x,z,jump:pendingJump && step === 0 }, dt/steps, scene.surface);
    }
    pendingJump = false;
    moving = Math.hypot(player.x - previousX, player.z - previousZ) > .003;
    prompt();
    frame.time += dt;
  } else if (mode === 'title') frame.time += dt;
  scene.draw(player, frame.time, mode, moving, dt);
  requestAnimationFrame(frame);
}
frame.last = performance.now();
frame.time = 0;

try {
  scene = makeScene(canvas);
  player = newRun(scene.surface);
  scene.draw(player, 0, 'title', false, 0);
  start.disabled = false;
  setMode('title');
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  byId('story').textContent = '无法加载布景。请启用 WebGL 2 后重新打开。';
  start.textContent = '布景无法打开';
}
