import { makeScene } from './scene.js';
import { advance, atHome, nearby, newRun, supplies } from './route.js';

let hostInfo = getHostInfo();
const en = (new URLSearchParams(location.search).get('lang') || hostInfo.language) === 'en';
const local = (zh, english) => en ? english : zh;
document.documentElement.lang = en ? 'en' : 'zh-CN';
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
const title = local('针脚小径', 'Thread & Thimble');
const story = local('雨夜掀开了屋顶的一角。天黑前，去缝纫桌上借回三件材料。', 'Last night’s rain pulled loose a corner of the roof. Borrow three supplies from the sewing table before dark.');
const restart = local('再走一次', 'Play again');
const useKey = local('按 E / B，或轻触「使用」', 'Press E / B, or tap Use');
const label = item => en ? item.en : item.zh;

const tags = supplies.map(item => {
  const tag = document.createElement('span');
  tag.className = 'supply';
  tag.textContent = label(item);
  byId('supplies').append(tag);
  return tag;
});
if (en) {
  byId('keys').innerHTML = '<li><kbd>WASD / Arrows</kbd> Move</li><li><kbd>Space / A</kbd> Jump</li><li><kbd>E / B</kbd> Borrow &amp; mend</li><li><kbd>Esc / Start</kbd> Pause</li>';
  for (const [key, direction] of Object.entries({ UP: 'up', LEFT: 'left', DOWN: 'down', RIGHT: 'right' })) {
    touch.querySelector(`[data-key="${key}"]`).setAttribute('aria-label', `Move ${direction}`);
  }
  byId('touch-use').textContent = 'Use';
  byId('touch-use').setAttribute('aria-label', 'Borrow and mend');
  byId('touch-jump').setAttribute('aria-label', 'Jump');
  byId('touch-jump').textContent = 'Jump';
  pauseButton.setAttribute('aria-label', 'Pause');
}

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
    phone: local('手机', 'Phone'),
    wifi: local('Wi-Fi 手柄', 'Wi-Fi controller'),
    gamepad: local('无线手柄', 'Gamepad'),
  }[currentPad.transport] || (currentPad ? local('手柄', 'Controller') : '');
  connection.textContent = currentPad && mode === 'playing' ? '1P · ' + name : '';
  const qr = hostInfo.qr;
  const url = hostInfo.url;
  const port = Math.max(0, hostInfo.wifiController?.port || 0);
  const addresses = Array.isArray(hostInfo.addresses) ? hostInfo.addresses : [];
  pairing.replaceChildren();
  pairing.hidden = !(qr || url || port || currentPad);
  if (typeof qr === 'string' && qr) {
    const image = document.createElement('img');
    image.src = qr.startsWith('data:image/') ? qr : 'data:image/png;base64,' + qr;
    image.alt = local('手机手柄二维码', 'Phone controller QR code');
    pairing.append(image);
  }
  for (const line of [url && local('手机房间 ', 'Phone room ') + url,
    port && local('无线手柄 TCP ', 'Controller TCP ') + (addresses[0] ? addresses[0] + ':' : '') + port,
    currentPad && ['1P', name, currentPad.controllerId].filter(Boolean).join(' · ')]) {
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
  byId('chapter').textContent = next === 'won' ? local('屋顶修好了', 'Roof mended') : local('缝纫桌下', 'Under the sewing table');
  byId('title').textContent = next === 'paused' ? local('歇一歇', 'Take a break') : title;
  byId('subtitle').textContent = next === 'title' ? local('布艺微缩探险', 'A miniature patchwork adventure') : '';
  byId('subtitle').hidden = next !== 'title' || en;
  byId('story').textContent = next === 'won' ? local('纽扣压住了边角，棉线缝牢了补丁。今晚可以安心听雨了。', 'The button holds the corner and the thread keeps the patch snug. Let it rain.') :
    next === 'paused' ? local('借到的材料都还在背包里。', 'Your borrowed supplies are in your bag.') : story;
  start.textContent = next === 'paused' ? local('继续探险', 'Continue') : next === 'won' ? restart : local('开始借物', 'Start borrowing');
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
  const objective = player.found.size === supplies.length ? local('回到小屋 · 修补屋顶', 'Return home and mend the roof') :
    local('借回屋顶材料', 'Borrow supplies for the roof') + ' · ' + player.found.size + '/' + supplies.length;
  byId('mission').textContent = objective;
  tags.forEach((tag, i) => tag.toggleAttribute('data-found', player.found.has(supplies[i].id)));
}

function prompt() {
  const item = nearby(player);
  let message = item ? local('借取', 'Borrow ') + label(item) + ' · ' + useKey : '';
  if (!message && atHome(player)) message = player.found.size === supplies.length ?
    local('修补屋顶', 'Mend the roof') + ' · ' + useKey :
    local('沿拼布往右走，跳上纽扣和线轴。', 'Follow the quilt to the right and jump up the button and spools.');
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
  byId('story').textContent = local('无法加载布景。请启用 WebGL 2 后重新打开。', 'The scene could not load. Enable WebGL 2 and reopen the game.');
  start.textContent = local('布景无法打开', 'Scene unavailable');
}
