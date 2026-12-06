// Exercise production campaign UI/serialization with the real simulation and SDK.
// Rendering/audio are replaced to keep the checkpoint tests independent of WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as simulation from '../../game-library/web/mini4wd-3d/simulation.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const sdk = fs.readFileSync(root + 'playlink-joystick/playlink-gamepad.js', 'utf8');
const game = fs.readFileSync(root + 'game-library/web/mini4wd-3d/game.js', 'utf8').replace(/^import .*;\n/gm, '');
const key = 'puretv:save:' + JSON.stringify(['mini4wd-3d', 'campaign']);
const checkpoint = (stage = 4, completed = false) => ({schemaVersion:1, stage, players:2, models:[1, 2], completed});

function openCampaign({stored = null, failWrites = false} = {}) {
  const elements = new Map(), frames = new Map(), timers = new Map(), statuses = [], writes = [];
  let value = stored === null ? null : JSON.stringify(stored), timerId = 0, now = 0;
  const document = Object.assign(new EventTarget(), {hidden:false, hasFocus:() => true});
  class Element extends EventTarget {
    constructor(id) {
      super(); Object.assign(this, {id, value:'0', hidden:false, disabled:false, dataset:{}, style:{}, childNodes:[],
        firstElementChild:{style:{}}, textContent:'', attributes:{}});
    }
    setAttribute(key, value) { this.attributes[key] = value; }
    getContext() { return {fillRect() {}, drawImage() {}}; }
    closest() { return null; }
    focus() { document.activeElement = this; }
    append(...nodes) { this.childNodes.push(...nodes); }
    replaceChildren(...nodes) { this.childNodes = nodes; }
    querySelectorAll() { return [...elements.values()].filter(element => element instanceof Button || element instanceof Select); }
    click() { this.dispatchEvent(new Event('click')); }
  }
  class Button extends Element {}
  class Select extends Element {}
  const selects = new Set(['mode', 'players', 'car-1', 'car-2']);
  document.getElementById = id => {
    if (!elements.has(id)) elements.set(id, id.endsWith('-button') ? new Button(id) : selects.has(id) ? new Select(id) : new Element(id));
    return elements.get(id);
  };
  document.createElement = tag => new Element(tag);
  document.getElementById('mode').value = 'coop';
  document.getElementById('players').value = '1';
  const window = new EventTarget();
  window.parent = window;
  window.localStorage = {
    getItem:slot => slot === key ? value : null,
    setItem:(_slot, data) => { if (failWrites) throw new Error('Quota exceeded'); value = data; writes.push(JSON.parse(data)); },
  };
  window.addEventListener('playlink:save-status', event => { statuses.push(event.detail); event.preventDefault(); });
  class SaveEvent extends Event { constructor(type, options) { super(type, options); this.detail = options.detail; } }
  class BattleRenderer { setCamera() {} render() {} }
  class BattleAudio { pause() {} setVolume() {} effect() {} update() {} enable() {} }
  const context = vm.createContext({window, document, Element, HTMLButtonElement:Button, HTMLSelectElement:Select,
    Event, CustomEvent:SaveEvent, URLSearchParams, location:{search:''}, navigator:{getGamepads:() => []},
    addEventListener:(...args) => window.addEventListener(...args), performance:{now:() => now},
    requestAnimationFrame:callback => { const id = ++timerId; frames.set(id, callback); return id; }, cancelAnimationFrame:id => frames.delete(id),
    setTimeout:(callback, delay) => { const id = ++timerId; timers.set(id, {callback, due:now + delay}); return id; }, clearTimeout:id => timers.delete(id),
    ...simulation, BattleRenderer, BattleAudio});
  vm.runInContext(sdk, context);
  vm.runInContext(game, context);
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  return {context, elements, window, document, writes, statuses,
    saved:() => value === null ? null : JSON.parse(value),
    state:() => window.__mini4wd,
    evaluate:source => vm.runInContext(source, context),
    click:id => document.getElementById(id).click(),
    async advance(ms) {
      const target = now + ms;
      for (;;) {
        const next = [...timers].filter(([, timer]) => timer.due <= target).sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        const [id, timer] = next; timers.delete(id); now = timer.due; timer.callback(); await settle();
      }
      now = target; await settle();
    }
  };
}

test('campaign autosaves every30s only during live coop and restores stage/player/model choices through Continue', async () => {
  const game = openCampaign({stored:checkpoint()});
  assert.equal(game.state().screen, 'menu');
  await game.advance(30000);
  assert.equal(game.writes.length, 0);
  game.click('continue-button');
  assert.equal(game.state().screen, 'play');
  assert.equal(game.state().world.stage, 4);
  assert.equal(game.state().playerCount, 2);
  assert.deepEqual(Array.from(game.state().world.cars.filter(car => !car.bot), car => car.model), [1, 2]);
  game.evaluate("simulation.world.cars.find(car=>car.id==='player-1').hp=37; simulation.world.time=18;");
  const before = game.writes.length;
  await game.advance(29999); assert.equal(game.writes.length, before);
  await game.advance(1); assert.equal(game.writes.length, before + 1);
  assert.deepEqual(game.saved(), checkpoint());
  assert.deepEqual(game.statuses.map(status => status.status), ['saving', 'saved']);
  assert.equal(game.statuses[0].slot, 'campaign');
  assert.equal(game.statuses[0].reason, 'timer');
  const reopened = openCampaign({stored:game.saved()});
  reopened.click('continue-button');
  assert.equal(reopened.state().world.stage, 4);
  assert.equal(reopened.state().world.time, 0);
  assert.equal(reopened.state().world.cars.find(car => car.id === 'player-1').hp, 100);
});

test('paused/versus/terminal rounds never downgrade next-stage or completed campaign checkpoints', async () => {
  const game = openCampaign({stored:checkpoint()});
  game.click('continue-button');
  game.click('pause-button');
  const paused = game.writes.length;
  await game.advance(30000);
  assert.equal(game.writes.length, paused);
  game.click('start-button');
  game.evaluate("simulation.world.phase='clear'; finishRound();");
  assert.deepEqual(game.saved(), checkpoint(5));
  const cleared = game.writes.length;
  await game.advance(60000);
  assert.equal(game.writes.length, cleared);
  assert.deepEqual(game.saved(), checkpoint(5));
  game.evaluate("simulation.world.stage=8; simulation.world.phase='complete'; finishRound();");
  assert.deepEqual(game.saved(), checkpoint(8, true));
  const completed = game.writes.length;
  await game.advance(30000); assert.equal(game.writes.length, completed);
  game.click('continue-button');
  assert.equal(game.elements.get('continue-button').hidden, true);
  game.elements.get('mode').value = 'versus';
  game.click('start-button');
  assert.equal(game.state().world.mode, 'versus');
  await game.advance(60000);
  assert.equal(game.writes.length, completed);
  assert.deepEqual(game.saved(), checkpoint(8, true));
});

test('campaign timer reports storage failure honestly and retains the existing save and notice', async () => {
  const game = openCampaign({stored:checkpoint(), failWrites:true});
  game.click('continue-button');
  await game.advance(30000);
  assert.deepEqual(game.saved(), checkpoint());
  assert.deepEqual(game.statuses.map(status => status.status), ['saving', 'error']);
  game.click('pause-button');
  assert.match(game.elements.get('notice').textContent, /无法保存进度/);
  assert.equal(game.state().world.stage, 4);
});

test('finishing a stage while the autosave capture yields cannot overwrite the newly advanced checkpoint', async () => {
  const game = openCampaign({stored:checkpoint()});
  game.click('continue-button');
  game.window.addEventListener('playlink:save-status', event => {
    if (event.detail.status === 'saving') queueMicrotask(() => game.evaluate("simulation.world.phase='clear'; finishRound();"));
  });
  await game.advance(30000);
  assert.equal(game.state().screen, 'clear');
  assert.deepEqual(game.saved(), checkpoint(5));
  assert.deepEqual(game.statuses.map(status => status.status), ['saving', 'skipped']);
});
