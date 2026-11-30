// Page entry: boots the renderer, HUD and audio, shows the title screen and runs the frame loop.
// Nothing of a run is saved: closing the tab ends it. The one thing kept between visits is the
// player's DeepSeek key for the hero chat (chat/key-store.js).
import { Timer } from 'three';
import { RenderEngine } from './render/engine.js';
import { DEFAULT_QUALITY } from './render/quality.js';
import { createUI } from './ui/index.js';
import { AudioEngine } from './audio/engine.js';
import { Input } from './game/input.js';
import { Game } from './game/game.js';
import { createKeyStore } from './chat/key-store.js';
import { warmUp } from './models/index.js';
import { lang, t } from './i18n/index.js';

const MAX_FRAME = 1 / 20;

// index.html is written in Chinese; the language chosen for this load (i18n/index.js) takes over here.
document.documentElement.lang = lang() === 'en' ? 'en' : 'zh-CN';
document.title = t('长夜薪火 EMBERWAKE');
document.querySelector('meta[name="description"]').content =
  t('长夜薪火：守住林间最后一堆篝火。白天伐木采集、建造箭塔与圣堂，夜晚抵御一波强过一波的怪物。');

const gameEl = document.getElementById('game');
const engine = new RenderEngine(gameEl, { quality: DEFAULT_QUALITY });
const audio = new AudioEngine();
const input = new Input(engine.renderer.domElement);
const chatKeys = createKeyStore();

let game = null;
let difficulty = 'normal';
let hero = 'emberguard';

function startGame(chosenDifficulty, chosenHero) {
  difficulty = chosenDifficulty;
  hero = chosenHero;
  game?.dispose();
  input.reset();
  game = new Game({ engine, ui, audio, input, difficulty, hero, seed: (Math.random() * 2 ** 31) >>> 0, keys: chatKeys });
  ui.showScreen('none');
}

const ui = createUI(document.getElementById('ui'), {
  startGame,
  restart: () => startGame(difficulty, hero),
  resume: () => game.setPaused(false),
  continueEndless: () => game.continueEndless(),
  craft: (id) => game.craft(id),
  selectBuilding: (id) => game.selectBuildingType(id),
  equip: (uid) => game.equip(uid),
  unequip: (slot) => game.unequip(slot),
  salvage: (uid) => game.salvage(uid),
  useConsumable: (id) => game.useConsumable(id),
  summonHero: (id) => game.summonHero(id),
  reviveHero: (id) => game.reviveHero(id),
  upgradeBuilding: (id) => game.upgradeBuilding(id),
  repairBuilding: (id) => game.repairBuilding(id),
  demolishBuilding: (id) => game.demolishBuilding(id),
  // ---- Merchant & gear ----
  buyGear: (uid) => game.buyGear(uid),
  buyGood: (id) => game.buyGood(id),
  buyConsumable: (id) => game.buyConsumable(id),
  restock: () => game.restock(),
  respec: (which) => game.respec(which),
  enhance: (uid) => game.enhance(uid),
  reforge: (uid) => game.reforge(uid),
  forgeGear: (id) => game.forgeGear(id), // smithy
  upgradeGear: (uid) => game.upgradeGear(uid),
  temper: (uid, ore) => game.temper(uid, ore),
  startTrial: (id) => game.startTrial(id), // Rift trial
  pickAltarTier: (id, tier) => game.pickAltarTier(id, tier),
  chatSay: (text, to) => game.chatSay(text, to),
  chatQuick: (id, to) => game.chatQuick(id, to),
  saveChatKey: (raw) => game.saveChatKey(raw),
  forgetChatKey: () => game.forgetChatKey(),
  setQuality: (q) => engine.setQuality(q),
  setVolume: (kind, v) => audio.setVolume(kind, v),
  sound: (name) => audio.play(name),
  // ---- Player progression ----
  spendAttribute: (id) => game.spendAttribute(id),
  chooseFaction: (id) => game.chooseFaction(id),
  rankSkill: (id) => game.rankSkill(id),
  castSkill: (slot) => game.castSkill(slot),
});
ui.showScreen('title', { difficulty, hero });
// Builds each model kind once while the title shows, so no kind's first appearance stalls a frame.
warmUp();

// ?debug exposes the live objects for poking at the run from the console or a test driver.
if (new URLSearchParams(location.search).has('debug')) {
  window.emberwake = { engine, ui, audio, startGame, get game() { return game; } };
}

// Browsers only start WebAudio from a user gesture.
const unlockAudio = () => {
  audio.unlock();
  window.removeEventListener('pointerdown', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
};
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) game?.setPaused(true);
});

const timer = new Timer();
function frame(now) {
  requestAnimationFrame(frame);
  timer.update(now);
  const dt = Math.min(timer.getDelta(), MAX_FRAME);
  if (game) game.frame(dt);
  else engine.render(dt);
}
requestAnimationFrame(frame);
