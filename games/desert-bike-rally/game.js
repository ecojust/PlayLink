'use strict';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#start');
const menu = document.querySelector('#menu');
const roadLength = 2800;
const lanes = [-.62, 0, .62];
const keys = new Set();
const taps = new Set();
const progress = document.querySelector('#progress');
const position = document.querySelector('#position');
const inventory = document.querySelector('#inventory');
const player = { distance: 0, lane: 0, speed: 0, item: null, swing: 0 };
let rivals, pickups, mode, time, finalRank;
let controller;
let previous = new Set();
let blocked = new Set();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rank = () => 1 + rivals.filter(rider => rider.distance > player.distance).length;

function reset() {
  Object.assign(player, { distance: 0, lane: 0, speed: 0, item: null, swing: 0 });
  rivals = ['#ec6944', '#ecc43e', '#76d0ac', '#916ed0'].map((color, index) => ({
    color, distance: 18 + index * 10, lane: lanes[index % lanes.length],
    speed: 69 + index * 4, baseSpeed: 76 + index * 4, stunned: 0,
  }));
  pickups = Array.from({ length: 29 }, (_, index) => ({
    distance: 34 + index * 93, lane: lanes[(index * 2) % lanes.length],
    item: index % 3 === 0 ? '弹簧拳套' : '泡沫弹', used: false,
  }));
  hud();
}

function setMode(next) {
  mode = next;
  window.PureTVGameRoom?.setPlaying(next === 'race');
  menu.hidden = next === 'race';
  if (next === 'race') return;
  document.querySelector('#heading').textContent = next === 'pause' ? '比赛暂停' : next === 'finish' ? '比赛结束' : '公路乱斗';
  document.querySelector('#message').textContent = next === 'pause' ? '按 START 或确认键继续'
    : next === 'finish' ? '最终排名　' + finalRank + ' / 5' : '骑摩托冲过荒漠，拾取赛道道具干扰对手。';
  button.textContent = next === 'pause' ? '继续比赛' : next === 'finish' ? '再赛一场' : '开始比赛';
  button.focus({ preventScroll: true });
}

function start() {
  if (mode === 'finish') reset();
  setMode('race');
}

const supported = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Space']);
addEventListener('keydown', event => {
  if (!supported.has(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
  if (!event.repeat) taps.add(event.code);
});
addEventListener('keyup', event => keys.delete(event.code));
function pauseOnBlur() {
  keys.clear();
  taps.clear();
  controller = undefined;
  if (mode === 'race') setMode('pause');
}
addEventListener('blur', pauseOnBlur);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseOnBlur(); });
button.addEventListener('click', start);

function readInput() {
  let remote;
  try {
    remote = window.PureTVGameRoom ? window.PureTVGameRoom.read()
      : JSON.parse(window.PureGameHost?.snapshot() || '{}').players?.find(seat => seat.connected && seat.inputActive !== false);
  } catch {
    // Standard gamepad and keyboard inputs are sampled even while the host starts.
  }
  const pad = Array.from(navigator.getGamepads?.() || []).find(device => device?.connected);
  const id = remote ? 'remote:' + remote.id + ':' + remote.cancelSeq : pad ? 'pad:' + pad.index : null;
  const mapping = { A: 0, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, START: 9 };
  const held = key => remote?.buttons?.[key] || pad?.buttons?.[mapping[key]]?.pressed;
  if (controller !== id) {
    if (controller && mode === 'race') setMode('pause');
    controller = id;
    blocked = new Set(['START', 'A'].filter(held));
  }
  for (const key of blocked) if (!held(key)) blocked.delete(key);
  const pressed = key => held(key) && !blocked.has(key) && !previous.has(key);
  const has = (...codes) => codes.some(code => keys.has(code));
  const left = has('ArrowLeft', 'KeyA') || held('LEFT');
  const right = has('ArrowRight', 'KeyD') || held('RIGHT');
  const axis = pad?.axes[0] || 0;
  const input = {
    turn: Number(Boolean(right)) - Number(Boolean(left)) || (Math.abs(axis) > .18 ? axis : 0),
    accelerate: has('ArrowUp', 'KeyW') || held('UP') || pad?.buttons?.[7]?.value > .15,
    brake: has('ArrowDown', 'KeyS') || held('DOWN') || pad?.buttons?.[6]?.value > .15,
    attack: taps.has('Space') || pressed('A'),
    pause: taps.has('Escape') || pressed('START'),
    enter: taps.has('Enter'),
  };
  previous = new Set(Object.keys(mapping).filter(held));
  taps.clear();
  return input;
}

function hud() {
  progress.textContent = Math.floor(player.distance / roadLength * 100) + '%';
  position.textContent = rank() + ' / 5';
  inventory.textContent = player.item || '道具　—';
}

function advance(input, dt) {
  player.speed = clamp(player.speed + (input.brake ? -120 : input.accelerate ? 72 : -21) * dt, 0, 121);
  player.lane = clamp(player.lane + input.turn * dt * (1.35 + player.speed * .005), -.98, .98);
  if (Math.abs(player.lane) > .88) player.speed = Math.max(0, player.speed - 51 * dt);
  player.distance = Math.min(roadLength, player.distance + player.speed * dt);
  player.swing = Math.max(0, player.swing - dt);
  for (const pickup of pickups) {
    if (!pickup.used && !player.item && Math.abs(pickup.distance - player.distance) < 7 && Math.abs(pickup.lane - player.lane) < .22) {
      pickup.used = true;
      player.item = pickup.item;
    }
  }
  if (input.attack && player.item) {
    const foam = player.item === '泡沫弹';
    const target = rivals.filter(rival => {
      const gap = rival.distance - player.distance;
      return (foam ? gap >= 0 && gap < 100 : Math.abs(gap) < 32) && Math.abs(rival.lane - player.lane) < (foam ? .42 : .55);
    }).sort((a, b) => Math.abs(a.distance - player.distance) - Math.abs(b.distance - player.distance))[0];
    player.item = null;
    player.swing = .26;
    if (target) {
      target.stunned = foam ? 1.7 : 2.2;
      target.speed *= .24;
    }
  }
  for (const [index, rival] of rivals.entries()) {
    rival.stunned = Math.max(0, rival.stunned - dt);
    const targetSpeed = rival.stunned ? 18 : rival.baseSpeed;
    rival.speed += (targetSpeed - rival.speed) * Math.min(1, dt * 2.2);
    rival.distance += rival.speed * dt;
    rival.lane = clamp(lanes[index % 3] + Math.sin(rival.distance / 86 + index) * .24, -.92, .92);
  }
  hud();
  if (player.distance >= roadLength) {
    finalRank = rank();
    setMode('finish');
  }
}

function project(distance, lane) {
  const depth = Math.max(.02, 1 - distance / 450);
  const bend = Math.sin((player.distance + distance) / 232) - Math.sin(player.distance / 232);
  return { x: 480 + bend * (1 - depth) * 190 + depth * lane * 372, y: 179 + depth ** 1.55 * 340, depth };
}

function drawBike(x, y, scale, color, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(lean);
  ctx.fillStyle = '#272026';
  ctx.fillRect(-9, -21, 18, 24);
  ctx.fillStyle = color;
  ctx.fillRect(-13, -37, 26, 23);
  ctx.fillStyle = '#131622';
  ctx.fillRect(-20, -39, 40, 6);
  ctx.fillRect(-10, -44, 20, 13);
  ctx.fillStyle = '#ffdb8e';
  ctx.beginPath();
  ctx.arc(0, -47, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f05b44';
  ctx.fillRect(-8, -24, 16, 4);
  ctx.restore();
}

function draw() {
  const sky = ctx.createLinearGradient(0, 0, 0, 230);
  sky.addColorStop(0, '#48395b');
  sky.addColorStop(1, '#ff8b52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = '#ffd27c';
  ctx.beginPath();
  ctx.arc(700, 118, 55, 0, Math.PI * 2);
  ctx.fill();
  for (const [index, color] of ['#804859', '#a85a53', '#bd6f55'].entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 250);
    for (let x = 0; x <= 960; x += 24) {
      ctx.lineTo(x, 162 + index * 9 + 25 * Math.sin(x / (40 + 12 * index) + index) + 12 * Math.cos(x / 21));
    }
    ctx.lineTo(960, 250);
    ctx.fill();
  }
  for (let segment = 44; segment >= 0; segment--) {
    const far = project((segment + 1) * 10, 0);
    const near = project(segment * 10, 0);
    const stripe = Math.floor((player.distance + segment * 10) / 16) % 2;
    ctx.fillStyle = stripe ? '#ab5d42' : '#ad6246';
    ctx.fillRect(0, far.y, 960, Math.max(1, near.y - far.y + 1));
    ctx.fillStyle = stripe ? '#383038' : '#40363c';
    ctx.beginPath();
    ctx.moveTo(far.x - far.depth * 372, far.y);
    ctx.lineTo(far.x + far.depth * 372, far.y);
    ctx.lineTo(near.x + near.depth * 372, near.y + 1);
    ctx.lineTo(near.x - near.depth * 372, near.y + 1);
    ctx.fill();
    if (stripe) {
      ctx.fillStyle = '#ffd287';
      ctx.fillRect(near.x - near.depth * 3, far.y, Math.max(1, near.depth * 6), Math.max(1, near.y - far.y));
    }
  }
  const finishGap = roadLength - player.distance;
  if (finishGap < 440) {
    const finish = project(finishGap, 0);
    const tile = finish.depth * 62;
    for (let column = 0; column < 12; column++) {
      ctx.fillStyle = column % 2 ? '#211b25' : '#fff1d4';
      ctx.fillRect(finish.x + (column - 6) * tile, finish.y, tile, Math.max(2, finish.depth * 16));
    }
  }
  const objects = [...rivals, ...pickups.filter(pickup => !pickup.used)].filter(object => {
    const gap = object.distance - player.distance;
    return gap > -6 && gap < 420;
  }).sort((a, b) => b.distance - a.distance);
  for (const object of objects) {
    const { x, y, depth } = project(object.distance - player.distance, object.lane);
    if (object.color) drawBike(x, y, depth, object.stunned ? '#fff5d9' : object.color, object.stunned ? .34 : 0);
    else {
      ctx.fillStyle = object.item === '泡沫弹' ? '#7ce8db' : '#ffcd56';
      ctx.fillRect(x - depth * 11, y - depth * 20, depth * 22, depth * 19);
      ctx.strokeStyle = '#201d30';
      ctx.strokeRect(x - depth * 6, y - depth * 15, depth * 12, depth * 9);
    }
  }
  const rider = project(0, player.lane);
  drawBike(rider.x, rider.y - 10, 1.18, '#6fb8ff', player.swing ? -.18 : 0);
  if (player.swing) {
    ctx.strokeStyle = '#fff1ce';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(rider.x, rider.y - 47, 38, -2.8, -.25);
    ctx.stroke();
  }
}

function frame(now) {
  const dt = time ? Math.min(.04, (now - time) / 1000) : 0;
  time = now;
  if (!document.hidden) {
    const input = readInput();
    if (mode === 'race') {
      if (input.pause) setMode('pause');
      else advance(input, dt);
    } else if (input.pause || input.attack || input.enter) start();
    draw();
  }
  requestAnimationFrame(frame);
}

reset();
setMode('menu');
requestAnimationFrame(frame);
