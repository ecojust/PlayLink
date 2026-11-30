// One run of the game: owns the simulation, the world view, build mode and the hero chat, and each
// frame glues input → sim.step → events → models → overlays / lights / audio → HUD. While the chat
// is open the sim stands still: the world keeps drawing, and a click on the ground marks a point
// for the heroes.
import * as THREE from 'three';
import { GameSim } from '../logic/sim.js';
import { fireLevel } from '../logic/fire.js';
import { HeroChat } from '../chat/controller.js';
import { WorldView } from './world-view.js';
import { EventRouter } from './event-router.js';
import { BuildMode } from './build-mode.js';
import { HoverPicker } from './hover.js';
import { cameraRelativeMove, pickFood } from './view-math.js';
import { describeTarget, heroTag, merchantTag, MERCHANT_TAG } from './labels.js';
import { KEYS, codeOf } from './keys.js';
import { BUILDINGS } from '../config/content.js';
import { MERCHANT } from '../config/balance.js';
import { t } from '../i18n/index.js';

const MAX_SIM_STEP = 1 / 30; // the largest dt sim.step takes; it sub-steps internally
const WHEEL_ZOOM = 0.01;
// KeyboardEvent.code values per action in KEYS, what pressing a code does, and a building per digit.
const CODES = Object.fromEntries(Object.entries(KEYS).map(([action, keys]) => [action, keys.map(codeOf)]));
const ACTION_OF = new Map(Object.entries(CODES).flatMap(([action, codes]) => codes.map((code) => [code, action])));
const BUILD_HOTKEYS = new Map(Object.entries(BUILDINGS).map(([id, b]) => [codeOf(b.hotkey), id]));
// The panel that shows a selected building, and the set of them.
const panelOf = (type) => BUILDINGS[type].panel ?? 'building';
const SELECTION_PANELS = new Set(Object.keys(BUILDINGS).map(panelOf));
const MERCHANT_PANEL = 'merchant';
const PANEL_ONLY = new Set(['merchant', 'altar']); // clicking one opens its panel and nothing else
// Per light kind: how bright the real light is and how much it flickers.
const LIGHT_STYLE = {
  fire: { intensity: 1.25, flicker: 0.6 },
  brazier: { intensity: 1, flicker: 0.45 },
  torch: { intensity: 0.9, flicker: 0.5 },
  temple: { intensity: 0.8, flicker: 0.1 },
  smithy: { intensity: 0.9, flicker: 0.35 },
  gear: { intensity: 0.6, flicker: 0.15 },
};
const INTENSITY_RADIUS = 22; // monsters this close to the fire or the player raise the music
const SELECT_COLOR = 0xfff0c0;
const RANGE_COLOR = 0xffc36b;
const HOVER_COLOR = 0xffffff;
const GUARD_COLOR = 0x9fd8ff;
const HOLD_COLOR = 0xb4e8a0;
const GUARD_RING_TIME = 3; // seconds the guard circle stays up after G moves it
const ELITE_TAG = 0xffb070; // an elite's name over its head
const CHAMPION_TAG = 0xff6a4a; // an elite champion's (精英首领), hotter
const MARK_COLOR = 0xffd98a;
const MARK_RADIUS = 1.2;
const SPEECH_TIME = 5; // seconds a hero's answer stays over its head
const SPEECH_FADE = 0.5; // the last seconds of it, fading

const forward = new THREE.Vector3();

export class Game {
  // keys: the DeepSeek key store the hero chat uses (chat/key-store.js).
  constructor({ engine, ui, audio, input, difficulty, hero, seed, keys }) {
    this.engine = engine;
    this.ui = ui;
    this.audio = audio;
    this.input = input;
    this.difficulty = difficulty;
    this.sim = new GameSim({ seed, difficulty, hero });
    this.view = new WorldView(engine, this.sim, seed);
    this.build = new BuildMode({ engine, sim: this.sim, ui });
    this.picker = new HoverPicker(engine.camera, engine.renderer.domElement, engine.heightAt, engine.drapeAt);
    this.modelFor = this.view.modelFor.bind(this.view);
    this.router = new EventRouter({
      view: this.view,
      engine,
      ui,
      audio,
      sim: this.sim,
      onGameOver: (stats) => this.end('gameover', stats),
      onVictory: (stats) => this.end('victory', stats),
    });

    this.paused = false;
    this.over = false;
    this.selection = null; // building entity id shown in the info panel
    this.altarId = null; // Rift trial: the altar whose panel is open
    this.hover = null; // { kind, id, entity, radius } under the cursor
    this.guardRingFor = 0; // seconds left showing the guard circle
    this.aim = { x: 0, z: 0 };
    this.simInput = { move: { x: 0, z: 0 }, aim: this.aim, primary: false, target: null, autoAct: false };
    this.lightList = [];
    this.timeOfDay = { phase: 'day', t: 0, bloodMoon: false };
    this.speech = new Map(); // hero type → { text, left (s) }: its last answer, over its head
    this.chat = new HeroChat({
      sim: this.sim,
      keys,
      onSpeak: (type, text) => this.speech.set(type, { text, left: SPEECH_TIME }),
    });
    this.chatting = false; // the chat panel was open last frame
    this.mark = { x: 0, z: 0 }; // the point marked in the chat ('mark' in an order)

    const { player } = this.sim.world;
    engine.cameraRig.follow(player.x, engine.heightAt(player.x, player.z), player.z);
    this.router.syncMusic(this.sim.world.clock.phase, this.sim.world.clock.night);
  }

  frame(dt) {
    // However the chat closes (Esc, its X, another panel, the end of the run), what it asked is
    // dropped, and keys held down while typing are forgotten.
    const chatting = !this.over && this.ui.currentPanel() === 'chat';
    if (this.chatting && !chatting) {
      this.chat.abort();
      this.input.reset();
    }
    this.chatting = chatting;
    if (this.paused) {
      if (this.input.drainPresses().some((code) => ACTION_OF.get(code) === 'escape')) this.setPaused(false);
      this.input.drainClicks();
      this.input.drainWheel();
      this.engine.render(0);
      return;
    }
    // After the end the sim stops, but deaths and dissolves still play out behind the end screen.
    if (this.over) this.view.sync(dt);
    else if (chatting) this.chatFrame(dt);
    else this.tick(dt);
    this.engine.render(dt);
  }

  // A frame with the chat open: the sim and the models stand still while the camera, the effects
  // and the overlays run on. Keys typed into the chat never reach here (input.js). Nothing in the
  // world is under the cursor meanwhile, whatever the tick that opened the chat picked.
  chatFrame(dt) {
    const { input, engine } = this;
    this.hover = null;
    if (input.drainPresses().some((code) => ACTION_OF.get(code) === 'escape')) this.ui.closePanel();
    const wheel = input.drainWheel();
    if (wheel) engine.cameraRig.zoomBy(wheel * WHEEL_ZOOM);
    const clicks = input.drainClicks();
    if (clicks.some((c) => c.button === 'left') && !this.ui.isPointerOverUI()) {
      const ground = engine.pickGround(input.pointer.x, input.pointer.y);
      if (ground) {
        this.mark.x = ground.x;
        this.mark.z = ground.z;
      }
    }
    this.drawOverlays(dt);
    this.ui.update(this.uiState(), dt);
  }

  tick(dt) {
    const { input, engine, sim } = this;
    this.handleKeys(input.drainPresses());
    const wheel = input.drainWheel();
    if (wheel) engine.cameraRig.zoomBy(wheel * WHEEL_ZOOM);

    const clicks = input.drainClicks();
    const overUI = this.ui.isPointerOverUI();
    const ground = overUI ? null : engine.pickGround(input.pointer.x, input.pointer.y);
    if (ground) {
      this.aim.x = ground.x;
      this.aim.z = ground.z;
    }
    const leftPressed = !overUI && clicks.some((c) => c.button === 'left');
    const rightPressed = !overUI && clicks.some((c) => c.button === 'right');
    const leftHeld = input.buttons.left && !overUI;

    let primary = false;
    let target = null;
    if (this.build.active) {
      if (rightPressed) this.build.exit();
      this.build.update(ground, { pressed: leftPressed, held: leftHeld }, dt);
      this.hover = null;
    } else {
      // A fallen player reaches nothing in the world until the respawn.
      const reach = ground !== null && sim.world.player.alive;
      this.hover = reach ? this.picker.pick(sim.world, input.pointer.x, input.pointer.y, ground, this.modelFor) : null;
      const { hover } = this;
      if (hover?.kind === 'monster') {
        this.aim.x = hover.entity.x;
        this.aim.z = hover.entity.z;
      } else if (hover && !PANEL_ONLY.has(hover.kind)) {
        target = hover.id;
      }
      if (leftPressed && hover?.kind === 'building') this.select(hover.id);
      if (leftPressed && hover?.kind === 'merchant') this.openMerchant();
      if (leftPressed && hover?.kind === 'altar') this.selectAltar(hover.id); // Rift trial
      // Clicking a healthy building only opens its panel; holding on a damaged one repairs it. Clicking
      // the merchant or an altar only opens its panel.
      const building = hover?.kind === 'building' ? hover.entity : null;
      primary = (leftHeld || leftPressed) && !PANEL_ONLY.has(hover?.kind) && (!building || building.hp < building.maxHp);
    }

    engine.camera.getWorldDirection(forward);
    const flat = Math.hypot(forward.x, forward.z) || 1;
    const move = cameraRelativeMove(forward.x / flat, forward.z / flat, {
      forward: this.held('forward'),
      back: this.held('back'),
      left: this.held('left'),
      right: this.held('right'),
    });
    const { simInput } = this;
    simInput.move = move;
    simInput.primary = primary;
    simInput.target = target;
    simInput.autoAct = this.held('autoAct');

    const steps = Math.ceil(dt / MAX_SIM_STEP - 1e-6); // the epsilon keeps a 1/30 s frame at one step
    for (let k = 0; k < steps; k++) sim.step(dt / steps, simInput);

    this.router.route(sim.drainEvents(), dt);
    this.view.sync(dt);
    this.syncSelection();
    this.syncMerchantPanel();
    this.syncAltar();
    this.drawOverlays(dt);
    this.feedEngine();
    this.feedAudio();
    this.ui.update(this.uiState(), dt);
  }

  // ---- input ----

  held(action) {
    return CODES[action].some((code) => this.input.isDown(code));
  }

  // Presses; the held keys (moving, auto-act) are read in tick.
  handleKeys(codes) {
    const { sim } = this;
    for (const code of codes) {
      if (BUILD_HOTKEYS.has(code)) {
        this.selectBuildingType(BUILD_HOTKEYS.get(code));
        continue;
      }
      const action = ACTION_OF.get(code);
      switch (action) {
        case 'escape':
          this.escape();
          break;
        case 'build':
        case 'craft':
        case 'bag':
          this.togglePanel(action);
          break;
        case 'eat':
          this.eat();
          break;
        case 'salve':
        case 'torch':
          this.useConsumable(action);
          break;
        case 'guard':
          if (this.command(sim.setGuardPoint(this.aim.x, this.aim.z))) {
            this.engine.fx.burst('holyNova', this.aim.x, 0.2, this.aim.z, { scale: 0.4 });
            this.guardRingFor = GUARD_RING_TIME;
            this.ui.toast(t('英雄将守卫这里'), 'info');
          }
          break;
        case 'callNight':
          this.command(sim.callNight());
          break;
        case 'chat':
          this.openChat();
          break;
        case 'merchant':
          this.merchantKey();
          break;
        case 'turnLeft':
          this.engine.cameraRig.rotateStep(-1);
          break;
        case 'turnRight':
          this.engine.cameraRig.rotateStep(1);
          break;
        // ---- Player progression ----
        case 'cultivate':
          this.togglePanel('cultivate');
          break;
        case 'skills':
          this.castSkill(CODES.skills.indexOf(code));
          break;
      }
    }
  }

  // Esc peels back one layer: build mode, then an open panel, then pauses.
  escape() {
    if (this.build.active) {
      this.build.exit();
    } else if (this.ui.currentPanel()) {
      this.ui.closePanel();
    } else {
      this.setPaused(true);
    }
  }

  togglePanel(name) {
    if (this.ui.currentPanel() === name) this.ui.closePanel();
    else this.ui.openPanel(name);
  }

  // The chat opens with the point under the cursor marked, and nothing held or selected.
  openChat() {
    this.build.exit();
    this.selection = null;
    this.input.reset();
    this.mark.x = this.aim.x;
    this.mark.z = this.aim.z;
    this.ui.openPanel('chat');
  }

  eat() {
    const { player, consumables } = this.sim.uiState();
    const food = pickFood(consumables, player.hunger, player.maxHunger);
    if (!food) {
      this.ui.toast(t('没有可以吃的食物'), 'error');
      return;
    }
    this.command(this.sim.use(food));
  }

  // Shows a failed command's reason. Returns whether it succeeded.
  command(result) {
    if (!result.ok) {
      this.ui.toast(result.reason, 'error');
    }
    return result.ok;
  }

  select(id) {
    this.build.exit();
    this.selection = id;
    this.ui.openPanel(panelOf(this.sim.world.buildings.get(id).type));
  }

  // A selection lasts while its panel is open and its building stands: the panel's own X closes it
  // inside the UI, and a building that is gone takes its panel with it.
  syncSelection() {
    if (this.selection === null) return;
    const shown = SELECTION_PANELS.has(this.ui.currentPanel());
    if (shown && this.sim.world.buildings.has(this.selection)) return;
    if (shown) this.ui.closePanel();
    this.selection = null;
  }

  // ---- Merchant & gear ----

  // M: shut his panel, or open it.
  merchantKey() {
    if (this.ui.currentPanel() === MERCHANT_PANEL) this.ui.closePanel();
    else this.openMerchant();
  }

  // Why the player can't trade with him now (away, packing up, or out of MERCHANT.reach), or null.
  merchantAway() {
    const m = this.sim.world.merchant;
    const p = this.sim.world.player;
    if (m === null || m.state === 'leaving') return t('行商不在营地');
    if (Math.hypot(m.x - p.x, m.z - p.z) > MERCHANT.reach + m.radius) return t('走近行商才能交易');
    return null;
  }

  // The M key and a click on him both open his panel through here.
  openMerchant() {
    const away = this.merchantAway();
    if (away !== null) {
      this.ui.toast(away, 'error');
      return;
    }
    this.build.exit();
    this.selection = null;
    this.ui.openPanel(MERCHANT_PANEL);
  }

  // His panel closes as he packs up to leave or the player walks away from him.
  syncMerchantPanel() {
    if (this.ui.currentPanel() === MERCHANT_PANEL && this.merchantAway() !== null) this.ui.closePanel();
  }

  buyGear(uid) {
    this.command(this.sim.buyGear(uid));
  }

  buyGood(id) {
    this.command(this.sim.buyGood(id));
  }

  buyConsumable(id) {
    this.command(this.sim.buyConsumable(id));
  }

  restock() {
    this.command(this.sim.restock());
  }

  respec(which) {
    this.command(this.sim.respec(which));
  }

  enhance(uid) {
    this.command(this.sim.enhance(uid));
  }

  reforge(uid) {
    this.command(this.sim.reforge(uid));
  }

  // ---- Smithy ----

  forgeGear(id) {
    this.command(this.sim.forgeGear(id));
  }

  upgradeGear(uid) {
    this.command(this.sim.upgradeGear(uid));
  }

  temper(uid, ore) {
    this.command(this.sim.temper(uid, ore));
  }

  // ---- Rift trial ----

  selectAltar(id) {
    this.build.exit();
    this.altarId = id;
    this.ui.openPanel('trial');
  }

  // The altar panel's own X, another panel or the trial starting closes it.
  syncAltar() {
    if (this.altarId !== null && this.ui.currentPanel() !== 'trial') this.altarId = null;
  }

  startTrial(altarId) {
    if (this.command(this.sim.startTrial(altarId))) this.ui.closePanel();
  }

  pickAltarTier(altarId, tier) {
    this.sim.pickAltarTier(altarId, tier);
  }

  // ---- UI actions (called from main.js) ----

  selectBuildingType(buildingId) {
    if (this.ui.currentPanel()) this.ui.closePanel();
    this.build.enter(buildingId);
  }

  craft(recipeId) {
    this.command(this.sim.craft(recipeId));
  }

  equip(uid) {
    this.command(this.sim.equip(uid));
  }

  unequip(slot) {
    this.command(this.sim.unequip(slot));
  }

  salvage(uid) {
    this.command(this.sim.salvage(uid));
  }

  useConsumable(id) {
    this.command(id === 'torch' ? this.sim.lightTorch() : this.sim.use(id));
  }

  summonHero(heroId) {
    this.command(this.sim.summonHero(heroId));
  }

  reviveHero(heroId) {
    this.command(this.sim.reviveHero(heroId));
  }

  // ---- Player progression ----
  spendAttribute(id) {
    this.command(this.sim.spendAttribute(id));
  }

  chooseFaction(id) {
    this.command(this.sim.chooseFaction(id));
  }

  rankSkill(id) {
    this.command(this.sim.rankSkill(id));
  }

  // R V X (or a click on the slot) cast toward the ground point under the cursor.
  castSkill(slot) {
    this.command(this.sim.castSkill(slot, this.aim));
  }

  upgradeBuilding(id) {
    this.command(this.sim.upgrade(id));
  }

  repairBuilding(id) {
    this.command(this.sim.repair(id));
  }

  demolishBuilding(id) {
    this.command(this.sim.demolish(id));
  }

  // to: 'all' or a hero type. The mark is taken as it is now: the answer comes later.
  chatSay(text, to) {
    return this.chat.say(text, to, { x: this.mark.x, z: this.mark.z });
  }

  chatQuick(id, to) {
    this.chat.quick(id, to, this.mark);
  }

  saveChatKey(raw) {
    return this.chat.saveKey(raw);
  }

  forgetChatKey() {
    this.chat.forgetKey();
  }

  setPaused(paused) {
    if (this.over || paused === this.paused) return;
    this.paused = paused;
    this.input.reset();
    this.ui.showScreen(paused ? 'pause' : 'none', { difficulty: this.difficulty, hero: this.sim.progress.hero });
  }

  end(screen, stats) {
    this.over = true;
    this.audio.setIntensity(0); // feedAudio stops with the sim; the end screen gets the quiet bed
    this.build.exit();
    this.ui.closePanel();
    this.ui.showScreen(screen, stats);
  }

  // The victory screen gives way to the endless nights of the same run.
  continueEndless() {
    this.over = false;
    this.input.reset();
    this.ui.showScreen('none');
  }

  // ---- per-frame output ----

  drawOverlays(dt) {
    const { overlays } = this.engine;
    const { world } = this.sim;
    for (const m of world.monsters.values()) {
      if (m.boss) continue; // the HUD shows the boss bar
      const model = this.view.modelFor('monster', m.id);
      const top = m.y + model.height;
      if (m.elite) {
        overlays.hpBar(m.id, m.x, top + 0.35, m.z, m.hp / m.maxHp, 'elite');
        overlays.nameTag(m.id, m.x, top + 0.8, m.z, m.eliteName, m.champion ? CHAMPION_TAG : ELITE_TAG);
      } else if (m.hp < m.maxHp) {
        overlays.hpBar(m.id, m.x, top + 0.35, m.z, m.hp / m.maxHp, 'monster');
      }
    }
    for (const [type, said] of this.speech) {
      said.left -= dt;
      if (said.left <= 0) this.speech.delete(type);
    }
    for (const h of world.heroes.values()) {
      if (h.state !== 'active') continue;
      const { model } = this.view.heroes.get(h.id);
      overlays.hpBar(h.id, h.x, model.height + 0.35, h.z, h.hp / h.maxHp, 'ally');
      overlays.nameTag(h.id, h.x, model.height + 0.8, h.z, heroTag(h), 0xbfe3ff);
      const said = this.speech.get(h.type);
      if (said) overlays.speech(h.id, h.x, model.height + 0.8, h.z, said.text, Math.min(1, said.left / SPEECH_FADE));
    }
    const m = world.merchant;
    if (m !== null) {
      const { model } = this.view.merchant;
      overlays.nameTag(m.id, m.x, model.height + 0.5, m.z, merchantTag(m), MERCHANT_TAG[m.type]);
    }
    for (const b of world.buildings.values()) {
      if (b.hp >= b.maxHp) continue;
      overlays.hpBar(b.id, b.x, this.view.modelFor('building', b.id).height + 0.4, b.z, b.hp / b.maxHp, 'building');
    }
    if (this.selection) {
      const b = world.buildings.get(this.selection);
      overlays.ring('selection', b.x, b.z, b.footprint * 1.2, SELECT_COLOR, 0.8);
      const stats = BUILDINGS[b.type].levels?.[b.level - 1];
      if (stats) overlays.ring('selection-range', b.x, b.z, stats.range, RANGE_COLOR, 0.45);
    }
    // The points the heroes guard or hold, a circle each as wide as the widest reach there: while
    // the chat is open, while the temple is selected, and for a moment after G moves them.
    this.guardRingFor = Math.max(0, this.guardRingFor - dt);
    const templeSelected = this.selection !== null && world.buildings.get(this.selection).type === 'temple';
    if (this.chatting || templeSelected || this.guardRingFor > 0) {
      const posts = new Map();
      for (const h of world.heroes.values()) {
        const o = h.order;
        if (h.state !== 'active' || o.kind === 'follow') continue;
        const key = `${o.kind} ${o.x} ${o.z}`;
        const post = posts.get(key);
        if (!post || post.reach < h.reach) posts.set(key, { order: o, reach: h.reach });
      }
      for (const [key, { order: o, reach }] of posts) {
        overlays.ring(key, o.x, o.z, reach, o.kind === 'guard' ? GUARD_COLOR : HOLD_COLOR, 0.5);
      }
    }
    if (this.chatting) overlays.ring('chat-mark', this.mark.x, this.mark.z, MARK_RADIUS, MARK_COLOR, 0.9);
    if (this.hover && this.hover.kind !== 'monster') {
      overlays.ring('hover', this.hover.entity.x, this.hover.entity.z, this.hover.radius + 0.3, HOVER_COLOR, 0.35);
    }
  }

  feedEngine() {
    const { engine, sim } = this;
    const { clock, player } = sim.world;
    this.timeOfDay.phase = clock.phase;
    this.timeOfDay.t = clock.phaseTime / clock.phaseDuration;
    this.timeOfDay.bloodMoon = clock.bloodMoon;
    engine.setTimeOfDay(this.timeOfDay);

    const lights = sim.lights();
    const list = this.lightList;
    list.length = lights.length;
    for (let k = 0; k < lights.length; k++) {
      const l = lights[k];
      const style = LIGHT_STYLE[l.kind];
      list[k] = { x: l.x, z: l.z, radius: l.radius, color: l.color, intensity: style.intensity, flicker: style.flicker, kind: l.kind };
    }
    engine.setLightSources(list);
    engine.cameraRig.follow(player.x, engine.heightAt(player.x, player.z), player.z);
  }

  feedAudio() {
    const { audio, sim, engine } = this;
    const { player, fire, monsters } = sim.world;
    audio.setListener(player.x, player.z, engine.cameraRig.yaw);
    audio.setFireLevel(fireLevel(fire));
    let near = 0;
    let boss = false;
    const r2 = INTENSITY_RADIUS * INTENSITY_RADIUS;
    for (const m of monsters.values()) {
      if (m.boss) boss = true;
      const dp = (m.x - player.x) ** 2 + (m.z - player.z) ** 2;
      const df = (m.x - fire.x) ** 2 + (m.z - fire.z) ** 2;
      if (dp < r2 || df < r2) near++;
    }
    audio.setIntensity(boss ? 1 : Math.min(1, near / 12));
  }

  uiState() {
    const state = this.sim.uiState();
    state.hover = this.hover ? describeTarget(this.hover, state) : null;
    state.build = this.build.state;
    state.selection = this.selection ? this.sim.buildingInfo(this.selection) : null;
    state.altar = this.altarId ? this.sim.altarInfo(this.altarId) : null; // Rift trial
    state.paused = this.paused;
    state.chat = this.chat.view();
    return state;
  }

  dispose() {
    this.chat.abort();
    this.build.exit();
    this.view.dispose();
  }
}
