import { n as chapters, t as chapter } from './assets/levels-CVRJG1Og.js';
import { t as bus } from './assets/bus-B6XsRwpa.js';

// A checkpoint restarts the current wave, exactly like the native Retry action.
// Meshes, enemies, combat timers and player health are deliberately not serialized.
const KEY = 'wx.checkpoint.v1';
const params = new URLSearchParams(location.search);
const enabled = !['auto', 'capture', 'harness', 'nosave'].some(key => params.has(key));
const game = () => window.__full?.game;
export function validateCheckpoint(value) {
  if (!value || value.version !== 1 || !Object.hasOwn(chapters, value.level) ||
      !Number.isInteger(value.wave) || value.wave < 0 || value.wave >= chapters[value.level].waves.length) return null;
  return { version: 1, level: value.level, wave: value.wave };
}
export function captureCheckpoint() {
  const current = game();
  if (!enabled || !current || !['playing', 'paused'].includes(current.state)) return null;
  const director = current.director;
  if (!['prewave', 'intro', 'fight', 'clear'].includes(director.state)) return null;
  return validateCheckpoint({version: 1, level: chapter.id,
    wave: director.state === 'prewave' ? director.nextWave : director.wave});
}
function readCheckpoint() {
  const raw = localStorage.getItem(KEY);
  return raw === null ? null : validateCheckpoint(JSON.parse(raw));
}
function restoreCheckpoint(value) {
  const checkpoint = validateCheckpoint(value);
  if (!checkpoint) throw Error('Invalid wave checkpoint');
  if (checkpoint.level !== chapter.id) {
    const url = new URL(location.href);
    url.searchParams.set('level', checkpoint.level);
    url.searchParams.set('wave', String(checkpoint.wave + 1));
    url.searchParams.set('checkpoint', 'resume');
    url.searchParams.delete('state');
    location.assign(url.href);
    return;
  }
  const current = game();
  current.resetArena();
  current.player.setDrawn(true);
  current.director.begin(checkpoint.wave);
  current.setPaused(true);
}
const autosave = enabled && window.PlayLinkGamepad?.createAutosave({
  gameId: 'long-wind', slot: 'checkpoint', intervalMs: 30000,
  ready: () => !document.hidden && captureCheckpoint() !== null,
  capture: captureCheckpoint,
  persist: value => { localStorage.setItem(KEY, JSON.stringify(value)); return true; },
  read: readCheckpoint, restore: restoreCheckpoint
});
let menu, available, selected = 0;
function select(index) {
  selected = index;
  [...menu.querySelectorAll('button')].forEach((button, i) => {
    button.dataset.selected = String(i === selected);
  });
}
function startChapter() {
  game().director.begin(0);
  game().input.requestLock();
}
function activate() {
  if (selected === 0) void autosave?.load();
  else startChapter();
}
function syncMenu() {
  if (!menu) return;
  menu.hidden = !(enabled && available && game()?.state === 'title');
  document.querySelector('.wx .title .go')?.classList.toggle('checkpoint-hidden', !menu.hidden);
}
function mount() {
  if (!game()) { requestAnimationFrame(mount); return; }
  if (!enabled) return;
  if (params.get('checkpoint') === 'resume' && game().state === 'playing') {
    game().setPaused(true);
    const url = new URL(location.href);
    for (const key of ['checkpoint', 'wave', 'state']) url.searchParams.delete(key);
    history.replaceState(null, '', url.href);
  }
  try { available = readCheckpoint(); } catch { available = null; }
  if (!available) return;
  menu = document.createElement('div'); menu.id = 'long-wind-checkpoint';
  menu.setAttribute('aria-label', '存档');
  const continueButton = document.createElement('button');
  continueButton.textContent = `继续 · ${chapters[available.level].no} · 第 ${available.wave + 1} 战`;
  continueButton.title = '从本战开始恢复，恢复后保持暂停';
  const newButton = document.createElement('button'); newButton.textContent = '本章重新启程';
  menu.append(continueButton, newButton);
  for (const [index, button] of [continueButton, newButton].entries()) {
    button.addEventListener('focus', () => select(index));
    button.addEventListener('click', () => { select(index); activate(); });
  }
  const style = document.createElement('style');
  style.textContent = '#long-wind-checkpoint{position:fixed;z-index:4;bottom:10%;left:50%;transform:translateX(-50%);display:flex;gap:14px;max-width:94vw}#long-wind-checkpoint[hidden]{display:none}#long-wind-checkpoint button{font:16px "Noto Serif SC",serif;color:#e8d3ad;background:#0c0d0be8;border:1px solid #e8d3ad66;padding:12px 20px;border-radius:3px;cursor:pointer}#long-wind-checkpoint button[data-selected="true"],#long-wind-checkpoint button:focus-visible{outline:2px solid #e8d3ad;outline-offset:4px}.checkpoint-hidden{visibility:hidden}@media(max-width:600px){#long-wind-checkpoint{bottom:8%;gap:10px}#long-wind-checkpoint button{font-size:13px;padding:10px}}';
  document.head.append(style); document.body.append(menu); select(0); syncMenu();
}
// Native HUD has a window capture pointer handler that otherwise starts any
// title click. Claim only this menu, leaving its original keyboard/mouse path.
window.addEventListener('pointerdown', event => {
  if (menu && !menu.hidden && menu.contains(event.target)) event.stopImmediatePropagation();
}, true);
window.addEventListener('keydown', event => {
  if (!menu || menu.hidden) return;
  if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(event.code)) {
    event.preventDefault(); event.stopImmediatePropagation(); select(1 - selected);
  } else if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault(); event.stopImmediatePropagation(); activate();
  }
}, true);
export function checkpointMenu(edges) {
  if (!menu || menu.hidden) return false;
  if (edges.LEFT || edges.UP || edges.RIGHT || edges.DOWN) select(1 - selected);
  if (edges.START || edges.A || edges.X) activate();
  return true;
}
bus.on('game:state', syncMenu);
requestAnimationFrame(mount);
