import { BattleSimulation, createWorld, idleInput, STAGES, COLS, ROWS, WIDTH, HEIGHT } from './simulation.js';
import { BattleRenderer } from './renderer.js';
import { BattleAudio } from './audio.js';

const $ = id => document.getElementById(id);
const GAME_ID = 'mini4wd-3d';
const CAR_NAMES = ['回旋镖', '飞狐', '战龙'];
const driverList = count => Array.from({ length: count }, (_, index) => ({ id: `player-${index + 1}`, name: `玩家${index + 1}` }));
const keyboard = [new Set(), new Set()], pads = [new Set(), new Set()], native = new Set();
const blockedPads = [new Set(), new Set()], blockedNative = new Set(), blockedCodes = new Set(), heldCodes = new Set();
const keyboardMaps = [
  { KeyW: 'UP', KeyA: 'LEFT', KeyS: 'DOWN', KeyD: 'RIGHT', KeyJ: 'A', Space: 'A', KeyK: 'B', KeyX: 'B' },
  { ArrowUp: 'UP', ArrowLeft: 'LEFT', ArrowDown: 'DOWN', ArrowRight: 'RIGHT', Enter: 'A', ShiftRight: 'B' },
];
const seats = [null, null];
const cameras = ['follow', 'follow'];
const renderers = [null, null];
const contextLost = [false, false];
const soundtrack = new BattleAudio();
let connected = [], screen = 'menu', playerCount = 1, roomInfo = {}, renderError = '';
let simulation = new BattleSimulation(createWorld(driverList(1)));
let sound = true, audioReady = false, accumulator = 0, previous = performance.now(), hudElapsed = 1;
let mapStage = -1, mapBroken = -1, saveMessage = '', pauseReason = '';
const mapImage = document.createElement('canvas');
mapImage.width = COLS; mapImage.height = ROWS;
const mapContext = mapImage.getContext('2d');
const identity = player => player && `${player.transport || 'unknown'}:${player.id}:${player.controllerId || ''}`;
const clone = value => JSON.parse(JSON.stringify(value));
const unavailable = () => !!renderError || contextLost.slice(0, playerCount).some(Boolean);
function paintCars() {
  simulation.world.cars.forEach(car => {
    if (car.id === 'player-1') car.paint = '#42b9ef';
    if (car.id === 'player-2') car.paint = '#f3c44d';
  });
}
function updateReady() {
  $('start-button').disabled = unavailable();
  $('continue-button').disabled = unavailable();
  $('restart-button').disabled = unavailable();
}

function validCheckpoint(value) {
  return value && value.schemaVersion === 1 && Number.isInteger(value.stage) && value.stage >= 1 && value.stage <= 8 &&
    [1, 2].includes(value.players) && Array.isArray(value.models) && value.models.length === 2 &&
    value.models.every(model => Number.isInteger(model) && model >= 0 && model <= 2) && typeof value.completed === 'boolean';
}
let checkpoint = window.PlayLinkGamepad?.readSave(GAME_ID, 'campaign');
if (!validCheckpoint(checkpoint)) checkpoint = null;

function options() {
  return { mode: $('mode').value, players: Number($('players').value), models: [Number($('car-1').value), Number($('car-2').value)] };
}
function campaignCheckpoint(stage, completed = false) {
  if (simulation.world.mode !== 'coop') return null;
  const models = [0, 1].map(index => simulation.world.cars.find(car => car.id === `player-${index + 1}`)?.model ?? Number($(`car-${index + 1}`).value));
  return { schemaVersion: 1, stage, players: playerCount, models, completed };
}
function writeCheckpoint(value) {
  if (!validCheckpoint(value)) return false;
  if (window.PlayLinkGamepad?.writeSave(GAME_ID, 'campaign', value)) {
    checkpoint = value;
    saveMessage = value.completed ? '通关记录已保存在此设备。' : `已保存第 ${value.stage} 关起点；下次可从车库继续。`;
    return true;
  } else saveMessage = '此设备暂时无法保存进度；比赛仍可继续。';
  return false;
}
function persist(stage, completed = false) {
  return writeCheckpoint(campaignCheckpoint(stage, completed));
}
// Keep the existing stage-start format. A timer must never replace the next-stage
// or completed checkpoint after finishRound has advanced the campaign.
window.PlayLinkGamepad?.createAutosave?.({
  gameId: GAME_ID, slot: 'campaign',
  ready: () => screen === 'play' && simulation.world.mode === 'coop' &&
    simulation.world.phase === 'playing' && !unavailable(),
  capture: () => campaignCheckpoint(simulation.world.stage),
  persist: writeCheckpoint,
});
function unlockAudio() {
  if (!sound || audioReady) return;
  audioReady = true;
  soundtrack.setVolume(.22);
  Promise.resolve(soundtrack.enable(true)).catch(() => { audioReady = false; });
}
function tone(frequency = 420, duration = .08) {
  if (sound && audioReady) soundtrack.effect(frequency, duration);
}

function cancelInput() {
  heldCodes.forEach(code => blockedCodes.add(code));
  heldCodes.clear();
  keyboard.forEach(keys => keys.clear());
  pads.forEach((keys, index) => { keys.forEach(key => blockedPads[index].add(key)); keys.clear(); });
  native.forEach(key => blockedNative.add(key)); native.clear();
  simulation.inputs.clear(); accumulator = 0;
}
function inputFor(index) {
  const has = key => keyboard[index].has(key) || pads[index].has(key) || index === 0 && native.has(key);
  return { x: Number(has('RIGHT')) - Number(has('LEFT')), z: Number(has('DOWN')) - Number(has('UP')), gas: has('A'), brake: has('B') };
}

function ensureRenderer(index) {
  if (renderers[index] || renderError) return;
  try {
    renderers[index] = new BattleRenderer($(`canvas-${index + 1}`));
    renderers[index].setCamera(cameras[index]);
    const canvas = $(`canvas-${index + 1}`);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault(); contextLost[index] = true;
      if (index < playerCount) suspend('三维画面暂时中断，比赛已暂停。请等待画面恢复。');
      $('notice').textContent = '三维画面暂时中断，正在等待恢复。'; updateReady();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost[index] = false; updateReady();
      $('notice').textContent = '三维画面已恢复，请明确选择继续比赛。';
    });
  } catch (error) {
    renderError = error instanceof Error ? error.message : String(error);
    $('notice').textContent = '无法启动三维画面，请使用支持 WebGL 的浏览器或设备。';
    updateReady();
  }
}
function layout() {
  $('arena').dataset.players = String(playerCount);
  $('view-2').hidden = playerCount !== 2;
  for (let index = 0; index < playerCount; index++) ensureRenderer(index);
}
function focusable() {
  return Array.from($('menu').querySelectorAll('select,button')).filter(element => !element.disabled && !element.hidden && !element.closest('[hidden]'));
}
function focusFirst() {
  const target = screen === 'menu' ? $('mode') : $('start-button');
  target.focus({ preventScroll: true });
}
function moveFocus(direction) {
  const elements = focusable();
  if (!elements.length) return;
  const index = elements.indexOf(document.activeElement);
  elements[(index + direction + elements.length) % elements.length].focus();
}
function adjustChoice(direction) {
  const target = document.activeElement;
  if (!(target instanceof HTMLSelectElement) || !focusable().includes(target)) return;
  target.selectedIndex = (target.selectedIndex + direction + target.options.length) % target.options.length;
  target.dispatchEvent(new Event('change', { bubbles: true }));
}

function show(next, reason = '') {
  if (next === 'play' && unavailable()) return;
  cancelInput();
  screen = next;
  pauseReason = next === 'pause' ? reason : '';
  $('menu').hidden = next === 'play';
  $('menu-controls').hidden = next !== 'menu';
  $('pause-button').disabled = !['play', 'pause'].includes(next) || !!renderError;
  $('pause-button').textContent = next === 'pause' ? '继续' : '暂停';
  $('continue-button').hidden = true;
  $('restart-button').hidden = true;
  $('result-line').textContent = '';
  $('notice').textContent = renderError ? '三维画面暂不可用，请重新打开游戏。' : saveMessage;
  if (next === 'menu') {
    $('menu-title').textContent = '激斗四驱车';
    $('menu-description').textContent = '用车头撞击敌车侧面，收集补给。合作挑战八座赛场，或与对手争夺十次击破。';
    $('start-button').textContent = '开始比赛';
    $('continue-button').hidden = !checkpoint || checkpoint.completed;
    $('continue-button').textContent = checkpoint ? `继续闯关 · 第 ${checkpoint.stage} 关` : '继续闯关';
  } else if (next === 'pause') {
    $('menu-title').textContent = '比赛暂停';
    $('menu-description').textContent = reason || '比赛已暂停。按 START、Esc 或选择继续，重新出发。';
    $('start-button').textContent = '继续比赛';
    $('continue-button').hidden = false;
    $('continue-button').textContent = '返回车库';
    $('restart-button').hidden = false;
  } else if (next !== 'play') {
    const world = simulation.world;
    $('menu-title').textContent = next === 'complete' ? '八关突破！' : next === 'over' ? '挑战结束' : world.mode === 'versus' ? `${world.winner}获胜` : '赛场突破';
    $('menu-description').textContent = next === 'complete' ? '你穿越了所有赛场。再选一辆赛车，创造新的纪录。' : next === 'over' ? '车队已全部失去耐久。试试避开正面对撞，寻找侧面的机会。' : world.mode === 'versus' ? '率先达成十次击破，赢得本轮对战。' : `已完成${STAGES[world.stage - 1]}。下一站：${STAGES[world.stage] || '终点'}。`;
    $('result-line').textContent = world.cars.filter(car => !car.bot).map(car => `${car.name} · ${car.score} 分 · ${car.kills} 击破`).join('　 / 　');
    $('start-button').textContent = next === 'clear' && world.mode === 'coop' ? '进入下一关' : '重新比赛';
    $('continue-button').hidden = false;
    $('continue-button').textContent = '返回车库';
  }
  if (next !== 'play') { soundtrack.pause(); focusFirst(); }
  else if (sound && audioReady) Promise.resolve(soundtrack.enable(true)).catch(() => { audioReady = false; });
  updateReady();
  paintRoom(); paintHud();
}
function begin(saved = null) {
  if (unavailable()) return;
  unlockAudio();
  if (saved) {
    $('mode').value = 'coop'; $('players').value = String(saved.players);
    saved.models.forEach((model, index) => { $(`car-${index + 1}`).value = String(model); });
  }
  const settings = options();
  playerCount = settings.players;
  simulation = new BattleSimulation(createWorld(driverList(playerCount), saved?.stage || 1, settings.mode));
  simulation.world.cars.forEach((car, index) => { car.model = settings.models[index]; });
  paintCars();
  layout();
  if (unavailable()) return;
  $('car-2-field').hidden = playerCount !== 2;
  mapStage = -1; mapBroken = -1;
  saveMessage = '';
  persist(simulation.world.stage);
  show('play'); tone(620, .12);
}
function resume() {
  if (screen !== 'pause' || unavailable()) return;
  unlockAudio();
  show('play');
}
function pause(reason = '') {
  if (screen === 'play') show('pause', reason);
}
function restart() {
  if (unavailable()) return;
  unlockAudio();
  const world = simulation.world;
  const models = world.cars.filter(car => !car.bot).map(car => car.model);
  simulation = new BattleSimulation(createWorld(driverList(playerCount), world.phase === 'complete' ? 1 : world.stage, world.mode));
  simulation.world.cars.forEach((car, index) => { car.model = models[index] || 0; });
  paintCars();
  mapStage = -1; mapBroken = -1; show('play');
}
function primaryAction() {
  if (unavailable()) return;
  if (screen === 'menu') begin();
  else if (screen === 'pause') resume();
  else if (screen === 'clear' && simulation.world.mode === 'coop') {
    unlockAudio();
    simulation.reset(driverList(playerCount), Math.min(8, simulation.world.stage + 1), 'coop');
    paintCars();
    mapStage = -1; mapBroken = -1; show('play');
  } else if (screen !== 'play') restart();
}
function garage() {
  show('menu');
  preview();
}
function preview() {
  if (screen !== 'menu') return;
  const settings = options();
  playerCount = settings.players;
  $('car-2-field').hidden = playerCount !== 2;
  simulation = new BattleSimulation(createWorld(driverList(playerCount), 1, settings.mode));
  simulation.world.cars.forEach((car, index) => { car.model = settings.models[index]; });
  paintCars();
  layout(); mapStage = -1; paintHud();
}
function toggleCamera(index = 0) {
  cameras[index] = cameras[index] === 'follow' ? 'overview' : 'follow';
  renderers[index]?.setCamera(cameras[index]);
  $('camera-button').textContent = cameras[0] === 'follow' ? '全景镜头' : '跟随镜头';
}

function action(key, seat = 0) {
  unlockAudio();
  if (key === 'Y') { toggleCamera(seat); return; }
  if (key === 'START') {
    if (screen === 'play') pause();
    else primaryAction();
    return;
  }
  if (screen === 'play') return;
  if (key === 'UP' || key === 'DOWN') moveFocus(key === 'UP' ? -1 : 1);
  if (key === 'LEFT' || key === 'RIGHT') adjustChoice(key === 'LEFT' ? -1 : 1);
  if (key === 'A') {
    const target = document.activeElement;
    if (target instanceof HTMLButtonElement && focusable().includes(target)) target.click();
    else if (target instanceof HTMLSelectElement) moveFocus(1);
    else primaryAction();
  }
}

$('start-button').addEventListener('click', primaryAction);
$('continue-button').addEventListener('click', () => screen === 'menu' ? begin(checkpoint) : garage());
$('restart-button').addEventListener('click', restart);
$('pause-button').addEventListener('click', () => screen === 'pause' ? resume() : pause());
$('camera-button').addEventListener('click', () => toggleCamera(0));
$('sound-button').addEventListener('click', () => {
  sound = !sound;
  $('sound-button').textContent = sound ? '声音：开' : '声音：关';
  $('sound-button').setAttribute('aria-pressed', String(sound));
  if (sound) { audioReady = false; unlockAudio(); }
  else { soundtrack.pause(); soundtrack.enable(false); audioReady = false; }
});
['mode', 'players', 'car-1', 'car-2'].forEach(id => $(id).addEventListener('change', preview));

addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || blockedCodes.has(event.code)) return;
  if (event.code === 'Escape') {
    event.preventDefault();
    if (screen === 'play') pause(); else if (screen === 'pause') resume();
    return;
  }
  if (event.code === 'KeyC' && !(event.target instanceof Element && event.target.closest('select,input,textarea'))) { event.preventDefault(); toggleCamera(0); return; }
  if (screen !== 'play') return;
  const index = keyboardMaps[0][event.code] ? 0 : keyboardMaps[1][event.code] ? 1 : -1;
  if (index < 0 || index >= playerCount) return;
  event.preventDefault();
  heldCodes.add(event.code); keyboard[index].add(keyboardMaps[index][event.code]); unlockAudio();
});
addEventListener('keyup', event => {
  blockedCodes.delete(event.code); heldCodes.delete(event.code);
  keyboardMaps.forEach((mapping, index) => {
    const key = mapping[event.code];
    if (key && !Array.from(heldCodes).some(code => mapping[code] === key)) keyboard[index].delete(key);
  });
});
function suspend(reason) { if (screen === 'play') pause(reason); else cancelInput(); soundtrack.pause(); }
addEventListener('blur', () => suspend('窗口已离开，比赛暂停。准备好后明确选择继续。'));
document.addEventListener('visibilitychange', () => { if (document.hidden) suspend('游戏进入后台，比赛暂停。'); });

function deviceLabel(player) {
  return player.transport === 'phone' ? '手机' : player.transport === 'wifi' ? 'Wi-Fi 手柄' : '游戏手柄';
}
function paintRoom() {
  const lines = seats.slice(0, playerCount).map((key, index) => {
    const player = connected.find(item => identity(item) === key);
    return player ? `${index + 1}P · ${deviceLabel(player)}` : `${index + 1}P · 键盘`;
  });
  $('connection-status').textContent = lines.join('　');
  const room = $('room'); room.replaceChildren();
  const detail = [];
  if (screen !== 'play') {
    const qr = roomInfo.qr;
    if (typeof qr === 'string' && qr) {
      const image = document.createElement('img'); image.alt = '扫码连接手机手柄';
      image.src = qr.startsWith('data:image/') ? qr : 'data:image/png;base64,' + qr;
      room.append(image);
    }
    if (typeof roomInfo.url === 'string' && roomInfo.url) detail.push('手机房间：' + roomInfo.url);
    if (roomInfo.wifiController?.port) detail.push('Wi-Fi 手柄：' + (roomInfo.addresses?.[0] || '当前电视') + ':' + roomInfo.wifiController.port);
    seats.slice(0, playerCount).forEach((key, index) => {
      const player = connected.find(item => identity(item) === key);
      if (player) detail.push(`${index + 1}P · ${deviceLabel(player)} · ${player.controllerId || player.id}`);
    });
  }
  if (detail.length) { const text = document.createElement('p'); text.textContent = detail.join('\n'); room.append(text); }
  room.hidden = !room.childNodes.length;
}
window.PlayLinkGamepad?.connect({
  onPlayers(players) {
    const active = new Set(players.map(identity));
    seats.forEach((key, index) => {
      if (key && !active.has(key) && connected.some(player => identity(player) === key)) {
        if (index < playerCount) suspend(`玩家 ${index + 1} 的手柄已断开。可重新连接或改用键盘，然后选择继续。`);
        pads[index].clear(); blockedPads[index].clear();
      }
    });
    connected = players.slice();
    for (const player of players) {
      const key = identity(player);
      if (seats.includes(key)) continue;
      const index = seats.findIndex(seat => !seat || !active.has(seat));
      if (index !== -1) { seats[index] = key; pads[index].clear(); blockedPads[index].clear(); }
    }
    paintRoom();
  },
  onInput(input) {
    const index = seats.indexOf(identity(input));
    if (index < 0 || index >= playerCount) return;
    if (!input.pressed) { pads[index].delete(input.key); blockedPads[index].delete(input.key); return; }
    if (blockedPads[index].has(input.key)) return;
    const fresh = !pads[index].has(input.key);
    pads[index].add(input.key);
    if (fresh) action(input.key, index);
  },
});

if (window.PureGameHost) {
  try { roomInfo = JSON.parse(window.PureGameHost.getInfo() || '{}'); } catch { roomInfo = {}; }
  if (!roomInfo || typeof roomInfo !== 'object') roomInfo = {};
  const hostKeys = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'A', a: 'A', b: 'B', x: 'X', y: 'Y', Start: 'START', p: 'START' };
  window.PureGame = {
    roomInfo(info) { roomInfo = info || {}; paintRoom(); },
    networkChanged(info) { suspend('网络已变化，比赛暂停。'); roomInfo = info || {}; paintRoom(); },
    focus(active) { if (!active) suspend('游戏失去焦点，比赛暂停。'); },
    suspend(active) { if (active) suspend('系统已暂停比赛，请明确选择继续。'); },
    key(code, pressed) {
      const key = hostKeys[code]; if (!key) return;
      if (!pressed) { native.delete(key); blockedNative.delete(key); return; }
      // A browser-visible USB/Bluetooth pad already arrives through the SDK.
      // Keep native fallback for hosts without it; phone/Wi-Fi use their own seats.
      if (connected.some(player => player.transport === 'gamepad')) return;
      if (blockedNative.has(key)) return;
      const fresh = !native.has(key); native.add(key);
      if (fresh) action(key, 0);
    },
  };
}

function paintMaps() {
  const world = simulation.world;
  if (mapStage !== world.stage || mapBroken !== world.broken.length) {
    const broken = new Set(world.broken);
    const colors = { road: '#45505a', grass: '#455f43', water: '#226b90', bridge: '#b49a61', wall: '#89939b', rock: '#7e7a6d', tree: '#234934', ruin: '#92725e', oil: '#151d24' };
    simulation.map.forEach((tile, index) => { mapContext.fillStyle = colors[broken.has(index) ? 'road' : tile]; mapContext.fillRect(index % COLS, Math.floor(index / COLS), 1, 1); });
    mapStage = world.stage; mapBroken = world.broken.length;
  }
  for (let index = 0; index < playerCount; index++) {
    const context = $(`map-${index + 1}`).getContext('2d');
    context.drawImage(mapImage, 0, 0);
    for (const car of world.cars) {
      if (car.hp <= 0) continue;
      context.fillStyle = car.id === `player-${index + 1}` ? '#ffffff' : car.bot ? '#ff666b' : '#ffd166';
      context.fillRect(car.x / WIDTH * COLS - 1.5, car.z / HEIGHT * ROWS - 1.5, 3, 3);
    }
  }
}
function paintHud() {
  const world = simulation.world;
  $('stage-title').textContent = STAGES[world.stage - 1];
  $('progress').textContent = world.mode === 'coop' ? `第 ${world.stage} / 8 关　击破 ${world.kills} / ${world.goal}` : `对战 · 率先 ${world.goal} 次击破`;
  const time = Math.floor(world.time);
  $('timer').textContent = `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
  $('status').textContent = screen === 'pause' ? '已暂停' : screen === 'play' ? '' : screen === 'menu' ? '准备出发' : '比赛结束';
  for (let index = 0; index < playerCount; index++) {
    const car = world.cars.find(item => item.id === `player-${index + 1}`); if (!car) continue;
    $(`label-${index + 1}`).textContent = `${index + 1}P · ${CAR_NAMES[car.model]}`;
    const health = $(`health-${index + 1}`);
    health.setAttribute('aria-valuenow', String(car.hp)); health.firstElementChild.style.width = car.hp + '%';
    health.dataset.low = String(car.hp < 30);
    $(`stats-${index + 1}`).textContent = car.hp <= 0 ? playerCount > 1 || world.mode === 'versus' ? `等待复位 ${Math.max(0, Math.ceil(car.dead))} 秒` : '赛车已损坏' : `耐久 ${car.hp}　${car.score} 分　${car.kills} 击破${car.star > 0 ? ' · 无敌' : car.turbo > 0 ? ' · 涡轮' : ''}`;
  }
  paintMaps();
}
function finishRound() {
  const world = simulation.world;
  if (world.mode === 'coop' && ['clear', 'complete'].includes(world.phase)) persist(world.phase === 'complete' ? 8 : Math.min(8, world.stage + 1), world.phase === 'complete');
  tone(world.phase === 'over' ? 160 : 720, .2);
  show(world.phase);
}
function frame(now) {
  const elapsed = Math.min(.15, Math.max(0, (now - previous) / 1000)); previous = now;
  if (screen === 'play' && !unavailable()) {
    for (let index = 0; index < playerCount; index++) simulation.inputs.set(`player-${index + 1}`, inputFor(index));
    accumulator += elapsed;
    while (accumulator >= 1 / 60 && screen === 'play') {
      simulation.step(1 / 60); accumulator -= 1 / 60;
      paintCars(); // The upstream respawn restores its hashed paint; retain local seat colors.
      if (simulation.world.phase !== 'playing') finishRound();
    }
    const car = simulation.world.cars.find(item => item.id === 'player-1');
    if (audioReady && sound && car) soundtrack.update(Math.hypot(car.vx, car.vz), car.hp > 0);
  }
  for (let index = 0; index < playerCount && !renderError; index++) {
    if (contextLost[index]) continue;
    try { renderers[index]?.render(simulation.world, `player-${index + 1}`, elapsed); }
    catch (error) {
      renderError = error instanceof Error ? error.message : String(error);
      show('pause', '三维画面中断，请重新打开游戏。');
      $('start-button').disabled = true;
    }
  }
  hudElapsed += elapsed;
  if (hudElapsed >= .1) { paintHud(); hudElapsed = 0; }
  requestAnimationFrame(frame);
}
Object.defineProperty(window, '__mini4wd', { configurable: false, get: () => clone({
  screen, paused: screen === 'pause', pauseReason, playerCount, options: options(), cameras,
  world: simulation.world, inputs: driverList(playerCount).map((driver, index) => ({ id: driver.id, ...(screen === 'play' ? inputFor(index) : idleInput()) })),
  players: seats.map((key, index) => ({ seat: index + 1, device: connected.find(player => identity(player) === key) || null })),
  renderError, contextLost,
}) });
addEventListener('pagehide', () => { cancelInput(); soundtrack.pause(); });
preview(); show('menu'); requestAnimationFrame(frame);
