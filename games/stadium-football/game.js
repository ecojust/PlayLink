'use strict';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const menu = document.querySelector('#menu');
const button = document.querySelector('#start');
const title = document.querySelector('#title');
const message = document.querySelector('#message');
const clock = document.querySelector('#clock');
const scoreLabels = ['#blue', '#orange'].map(selector => document.querySelector(selector));
const field = { left: 75, right: 885, top: 80, bottom: 465, goalTop: 215, goalBottom: 330 };
const colors = ['#47aaff', '#ff9344'];
const keys = new Set();
const center = { x: 480, y: 272 };
const ball = { ...center, vx: 0, vy: 0 };
const score = [0, 0];
let players, active, remaining, kickoff, mode, lastTime, connected;
let previous = new Set();
let keyboardActions = new Set();
let inputIdentity;
let blockedButtons = new Set();

function resetPositions() {
  players = [
    [0, 405, 272], [0, 310, 145], [0, 170, 328],
    [1, 555, 272], [1, 650, 395], [1, 790, 210],
  ].map(([team, x, y]) => ({ team, x, y, homeX: x, homeY: y, phase: 0, facing: team === 0 ? 1 : -1, wait: 0 }));
  active = players[0];
  Object.assign(ball, center, { vx: 0, vy: 0 });
  kickoff = 0.75;
}

function newMatch() {
  score.fill(0);
  remaining = 90;
  resetPositions();
  updateHud();
}

function setMode(next) {
  mode = next;
  window.PureTVGameRoom?.setPlaying(next === 'play');
  menu.hidden = next === 'play';
  if (next === 'play') return;
  title.textContent = next === 'pause' ? '比赛暂停' : '球场对决';
  message.textContent = next === 'end'
    ? (score[0] === score[1] ? '平局' : score[0] > score[1] ? '蓝队获胜' : '橙队获胜') + '　' + score.join(' : ')
    : next === 'pause' ? '按 START 或确认键继续' : '三人制足球 · 单人对战';
  button.textContent = next === 'pause' ? '继续比赛' : next === 'end' ? '再赛一场' : '开球';
  button.focus({ preventScroll: true });
}

function confirm() {
  if (mode === 'end') newMatch();
  setMode('play');
}

function updateHud() {
  scoreLabels.forEach((label, index) => { label.textContent = score[index]; });
  const seconds = Math.ceil(remaining);
  clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

const controls = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD',
  'Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Escape', 'Enter']);
addEventListener('keydown', event => {
  if (!controls.has(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
  if (!event.repeat) keyboardActions.add(event.code);
});
addEventListener('keyup', event => keys.delete(event.code));
function cancelInput() {
  keys.clear();
  keyboardActions.clear();
  inputIdentity = undefined;
  if (mode === 'play') setMode('pause');
}
addEventListener('blur', cancelInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelInput(); });
button.addEventListener('click', confirm);

function readInput() {
  let host;
  try {
    host = window.PureTVGameRoom ? window.PureTVGameRoom.read()
      : JSON.parse(window.PureGameHost?.snapshot() || '{}').players?.find(player => player.connected && player.inputActive !== false);
  } catch {
    // The browser and keyboard remain available while the native host initializes.
  }
  const pad = Array.from(navigator.getGamepads?.() || []).find(gamepad => gamepad?.connected);
  const identity = host ? 'host:' + host.id + ':' + host.cancelSeq : pad ? 'pad:' + pad.index : null;
  if (connected && identity !== connected && mode === 'play') setMode('pause');
  connected = identity;
  const buttonNames = { A: 0, B: 1, X: 2, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  const pressed = name => Boolean(host?.buttons?.[name] || pad?.buttons?.[buttonNames[name]]?.pressed);
  if (inputIdentity !== identity) {
    blockedButtons = new Set(['A', 'X', 'START'].filter(pressed));
    inputIdentity = identity;
  }
  for (const name of blockedButtons) if (!pressed(name)) blockedButtons.delete(name);
  const edge = name => pressed(name) && !blockedButtons.has(name) && !previous.has(name);
  const has = (...codes) => codes.some(code => keys.has(code));
  const axis = index => Math.abs(pad?.axes[index] || 0) > .18 ? pad.axes[index] : 0;
  const x = Number(has('KeyD', 'ArrowRight') || pressed('RIGHT')) - Number(has('KeyA', 'ArrowLeft') || pressed('LEFT'));
  const y = Number(has('KeyS', 'ArrowDown') || pressed('DOWN')) - Number(has('KeyW', 'ArrowUp') || pressed('UP'));
  const input = { x: x || axis(0), y: y || axis(1), sprint: has('ShiftLeft', 'ShiftRight') || pressed('B'),
    shoot: keyboardActions.has('Space') || edge('A'), pass: keyboardActions.has('KeyE') || edge('X'),
    pause: keyboardActions.has('Escape') || edge('START'), enter: keyboardActions.has('Enter') };
  previous = new Set(Object.keys(buttonNames).filter(pressed));
  keyboardActions = new Set();
  return input;
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function move(player, x, y, speed, dt) {
  const length = Math.hypot(x, y);
  if (!length) return;
  const step = speed * dt / Math.max(1, length);
  player.x = clamp(player.x + x * step, field.left + 9, field.right - 9);
  player.y = clamp(player.y + y * step, field.top + 10, field.bottom - 10);
  if (Math.abs(x) > .1) player.facing = Math.sign(x);
  player.phase += dt * speed * .09;
}

function kick(player, target, speed) {
  const dx = target.x - ball.x;
  const dy = target.y - ball.y;
  const length = Math.hypot(dx, dy);
  if (!length) return;
  ball.vx = dx / length * speed;
  ball.vy = dy / length * speed;
  player.wait = .48;
}

function simulate(input, dt) {
  if (kickoff > 0) { kickoff -= dt; return; }
  remaining = Math.max(0, remaining - dt);
  if (!remaining) { updateHud(); setMode('end'); return; }

  move(active, input.x, input.y, input.sprint ? 215 : 158, dt);
  const close = distance(active, ball) < 43;
  if (input.shoot && close && active.wait <= 0) {
    kick(active, { x: field.right + 36, y: clamp(ball.y, 230, 315) }, 680);
  }
  if (input.pass) {
    const receiver = players.filter(player => player.team === 0 && player !== active)
      .sort((a, b) => distance(a, ball) - distance(b, ball))[0];
    if (close && active.wait <= 0) kick(active, receiver, 410);
    active = receiver;
  }

  const closestOrange = players.filter(player => player.team === 1)
    .reduce((first, second) => distance(first, ball) <= distance(second, ball) ? first : second);
  for (const player of players) {
    player.wait -= dt;
    if (player !== active) {
      const target = player === closestOrange
        ? ball
        : { x: player.homeX + (ball.x - center.x) * .23, y: player.homeY + (ball.y - center.y) * .19 };
      if (distance(player, target) > 9) move(player, (target.x - player.x) / 18, (target.y - player.y) / 18, player === closestOrange ? 117 : 104, dt);
      if (player === closestOrange && player.wait <= 0 && distance(player, ball) < 19 && Math.hypot(ball.vx, ball.vy) < 250) {
        kick(player, { x: field.left - 30, y: center.y }, player.x < 325 ? 365 : 185);
      }
    }
    const gap = distance(player, ball);
    if (gap > 0 && gap < 18 && player.wait <= 0 && Math.hypot(ball.vx, ball.vy) < 250) {
      ball.vx = (ball.x - player.x) / gap * 115;
      ball.vy = (ball.y - player.y) / gap * 115;
    }
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.exp(-1.12 * dt);
  ball.vy *= Math.exp(-1.12 * dt);
  if (ball.y < field.top + 5 || ball.y > field.bottom - 5) {
    ball.y = clamp(ball.y, field.top + 5, field.bottom - 5);
    ball.vy *= -.76;
  }
  if (ball.x < field.left || ball.x > field.right) {
    if (ball.y > field.goalTop + 6 && ball.y < field.goalBottom - 6) {
      score[ball.x > field.right ? 0 : 1]++;
      resetPositions();
    } else {
      ball.x = clamp(ball.x, field.left, field.right);
      ball.vx *= -.76;
    }
  }
  updateHud();
}

function ellipse(x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function paintField() {
  const background = ctx.createLinearGradient(0, 0, 0, 540);
  background.addColorStop(0, '#0e2035');
  background.addColorStop(1, '#071019');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 960, 540);
  for (let y = 54; y < 489; y += 432) {
    for (let x = 75; x < 890; x += 9) {
      ctx.fillStyle = x % 5 ? '#27405a' : '#7790a7';
      ctx.fillRect(x, y + x % 7, 5, 4);
    }
  }
  const width = field.right - field.left;
  const height = field.bottom - field.top;
  for (let index = 0; index < 12; index++) {
    ctx.fillStyle = index % 2 ? '#126257' : '#167266';
    ctx.fillRect(field.left + width * index / 12, field.top, width / 12, height);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#dff6ebaf';
  ctx.strokeRect(field.left, field.top, width, height);
  ctx.beginPath();
  ctx.moveTo(center.x, field.top);
  ctx.lineTo(center.x, field.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(center.x, center.y, 53, 0, Math.PI * 2);
  ctx.stroke();
  ellipse(center.x, center.y, 3, 3, '#e5ffe7');
  for (const side of [-1, 1]) {
    const edge = side === -1 ? field.left : field.right;
    ctx.strokeStyle = '#dcf6eea8';
    ctx.strokeRect(edge, 174, -side * 90, 196);
    ctx.strokeRect(edge, 216, -side * 38, 114);
    ctx.strokeStyle = colors[side === -1 ? 0 : 1];
    ctx.strokeRect(edge, field.goalTop, side * 27, field.goalBottom - field.goalTop);
    ctx.globalAlpha = .35;
    for (let y = field.goalTop + 10; y < field.goalBottom; y += 10) ctx.strokeRect(edge, y, side * 27, 1);
    ctx.globalAlpha = 1;
  }
}

function draw() {
  paintField();
  for (const player of [...players].sort((first, second) => first.y - second.y)) {
    const { x, y, team, phase, facing } = player;
    ellipse(x, y + 4, 15, 7, player === active ? '#b9f3ff' : '#06101b77');
    const stride = Math.sin(phase) * 4;
    ellipse(x - 5, y + stride, 4, 7, '#152438');
    ellipse(x + 5, y - stride, 4, 7, '#152438');
    ellipse(x, y - 5, 11, 8, colors[team]);
    ellipse(x + facing * 2, y - 11, 5.5, 5, team ? '#a76d50' : '#eac393');
  }
  ellipse(ball.x, ball.y + 4, 8, 4, '#07121b77');
  ellipse(ball.x, ball.y, 7, 7, '#faf5eb');
  ellipse(ball.x + 1, ball.y - 1, 2.8, 2.8, '#17253a');
  ellipse(ball.x - 4, ball.y + 2, 1.6, 1.6, '#17253a');
}

function frame(time) {
  const dt = lastTime ? Math.min(.035, (time - lastTime) / 1000) : 0;
  lastTime = time;
  if (!document.hidden) {
    const input = readInput();
    if (mode === 'play') {
      if (input.pause) setMode('pause');
      else simulate(input, dt);
    } else if (input.enter || input.shoot || input.pause) confirm();
    draw();
  }
  requestAnimationFrame(frame);
}

newMatch();
setMode('menu');
requestAnimationFrame(frame);
