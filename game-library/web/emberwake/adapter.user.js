// ==UserScript==
// @name         Emberwake · PlayLink controller
// @namespace    https://github.com/ecojust/PlayLink
// @version      1.3.0
// @description  Controller support and automatic/manual checkpoints for the original Emberwake.
// @match        https://dylanslife.com/games/emberwake/*
// @inject-into  page
// @sandbox      raw
// @require      https://raw.githubusercontent.com/ecojust/PlayLink/master/playlink-joystick/playlink-gamepad.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  let checkpoints;

  async function attachCheckpoints() {
    // The author and the packaged entries load the same versioned ES modules.
    // Reuse their Game class so the original loop still owns every run.
    let main = [...document.querySelectorAll('script[type="module"][src]')]
      .map(script => new URL(script.src))
      .find(url => url.origin === location.origin && url.pathname.endsWith('/4243102677/src/main.js'));
    // The Chinese packaged entry imports main.js inline after selecting its language.
    // Its versioned import map identifies the same original modules without injecting
    // a second main script (which would start another game loop).
    if (!main) {
      try {
        const map = JSON.parse(document.querySelector('script[type="importmap"]').textContent);
        const three = new URL(map.imports.three, document.baseURI);
        if (three.origin === location.origin && three.pathname.endsWith('/4243102677/lib/three.module.min.js')) {
          main = new URL('../src/main.js', three);
        }
      } catch { /* Author entries without this import map use their module script above. */ }
    }
    if (!main) return;
    const [{ Game }, { WorldView }, { DIFFICULTIES, PLAYER_HEROES }] = await Promise.all([
      import(new URL('./game/game.js', main).href),
      import(new URL('./game/world-view.js', main).href),
      import(new URL('./config/content.js', main).href)
    ]);
    installCheckpointTracking(WorldView);
    const ui = createCheckpointUI({
      capture: saveGame, restore: loadGame, resetControls: cancel,
      difficulties: Object.keys(DIFFICULTIES), heroes: Object.keys(PLAYER_HEROES)
    });
    const originalFrame = Game.prototype.frame;
    Game.prototype.frame = function (dt) {
      if (!ui.beforeFrame(this)) return;
      originalFrame.call(this, dt);
      ui.afterFrame(this);
    };
    checkpoints = ui;
  }

  function createCheckpointUI({ capture, restore, difficulties, heroes, resetControls }) {
    let game, checkpoint, continueFrom, dialog, autosave, deaths = 0;
    let saveButton, saveStatus;
    const label = (zh, en) => document.documentElement.lang.startsWith('en') ? en : zh;
    let titleButton, titleObserver, savedSlot, backdrop;

    // Each run owns its death checkpoint. The persistent slot is only used
    // when the player explicitly chooses to continue from the title screen.
    const database = new Promise((resolve, reject) => {
      const request = indexedDB.open('puretv.emberwake.checkpoint.v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('slots');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    async function slot(write) {
      const db = await database;
      return new Promise((resolve, reject) => {
        const tx = db.transaction('slots', write ? 'readwrite' : 'readonly');
        const store = tx.objectStore('slots');
        const request = write ? store.put(write, 'latest') : store.get('latest');
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = tx.onerror = () => reject(tx.error || new Error('Checkpoint storage failed'));
      });
    }

    function valid(record) {
      return record?.data?.version === checkpointVersion && heroes.includes(record.data.hero) &&
        difficulties.includes(record.data.difficulty);
    }

    function addResumeButton() {
      const menu = document.querySelector('.ew-title__menu');
      if (titleButton || !menu) return;
      titleObserver?.disconnect();
      titleButton = document.createElement('button');
      titleButton.type = 'button';
      titleButton.id = 'emberwake-resume-checkpoint';
      titleButton.className = 'ew-btn';
      titleButton.textContent = label('继续存档', 'Continue from save');
      titleButton.addEventListener('click', () => {
        if (document.getElementById('ui')?.dataset.screen !== 'title' || !valid(savedSlot)) return;
        const { data } = savedSlot;
        const title = menu.closest('.ew-screen--title');
        const difficulty = menu.querySelectorAll('.ew-diffs__opt')[difficulties.indexOf(data.difficulty)];
        const hero = title.querySelectorAll('.ew-picks__opt')[heroes.indexOf(data.hero)];
        const choose = menu.querySelector('.ew-btn--primary');
        const start = title.querySelector('.ew-title__heroes .ew-btn--primary');
        if (!difficulty || !hero || !choose || !start) return;
        continueFrom = savedSlot;
        difficulty.click();
        choose.click();
        hero.click();
        start.click();
      });
      menu.appendChild(titleButton);
    }

    slot().then(record => {
      if (!valid(record) || savedSlot) return;
      savedSlot = record;
      if (!document.querySelector('.ew-title__menu')) {
        titleObserver = new MutationObserver(addResumeButton);
        titleObserver.observe(document.body, { childList: true, subtree: true });
      }
      addResumeButton();
    }).catch(() => {}); // Availability only matters when a player chooses to save.

    function addSaveButton() {
      const footer = document.querySelector('.ew-pause .ew-sheet__foot');
      if (saveButton || !footer) return;
      saveButton = document.createElement('button');
      saveButton.type = 'button';
      saveButton.id = 'emberwake-save-checkpoint';
      saveButton.className = 'ew-btn';
      saveButton.textContent = label('存档', 'Save');
      saveButton.addEventListener('click', openPrompt);
      footer.insertBefore(saveButton, footer.querySelector('.ew-btn--primary'));
      saveStatus = document.createElement('p');
      saveStatus.className = 'ew-sheet__note';
      saveStatus.setAttribute('role', 'status');
      saveStatus.hidden = true;
      footer.after(saveStatus);
    }

    function notify(zh, en, kind = 'info') {
      const message = label(zh, en);
      if (saveStatus && game?.paused) {
        saveStatus.hidden = false;
        saveStatus.textContent = message;
      } else game?.ui.toast(message, kind);
    }

    function restoreCheckpoint(record) {
      try {
        restore(game, record.data);
        checkpoint = record;
        game.input.reset();
        resetControls?.();
      } catch {
        checkpoint = null;
        notify('无法读取此存档', 'Could not read this save.', 'error');
      }
      deaths = game.sim.stats.deaths;
    }

    function readyToSave(owner = game) {
      return game === owner && !!owner?.sim && checkpointRuns.has(owner.sim) &&
        !owner.over && !owner.sim.over && owner.sim.world.player.alive && !dialog &&
        document.getElementById('ui')?.dataset.screen !== 'title';
    }

    function captureCheckpoint(owner = game) {
      if (!readyToSave(owner)) return null;
      const record = { data: capture(owner) };
      if (!valid(record)) throw new Error('Invalid checkpoint');
      return record;
    }

    async function persistCheckpoint(record, owner = game) {
      // Preserve the existing in-run recovery checkpoint even if local storage fails.
      if (game === owner) checkpoint = record;
      await slot(record); // Only transaction completion means the full graph was persisted.
      savedSlot = record;
      addResumeButton();
      return true;
    }

    function startAutosave(owner) {
      autosave?.stop();
      autosave = window.PlayLinkGamepad?.createAutosave?.({
        gameId: 'emberwake', slot: 'latest', intervalMs: 30_000,
        ready: () => readyToSave(owner),
        capture: () => captureCheckpoint(owner),
        persist: record => persistCheckpoint(record, owner),
      });
    }

    async function save() {
      try {
        if (autosave) {
          const result = await autosave.saveNow('manual');
          if (result === true) notify('已存档', 'Game saved.');
          else if (result === false) notify('存档失败，请重试', 'Could not save. Please try again.', 'error');
        } else {
          // Older SDKs on the author's userscript entry keep manual saving available.
          const record = captureCheckpoint();
          if (!record) throw new Error('No active run');
          await persistCheckpoint(record);
          notify('已存档', 'Game saved.');
        }
      } catch {
        notify('存档失败', 'Could not save.', 'error');
      }
    }

    function closePrompt(confirm) {
      if (!dialog) return;
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      dialog.remove();
      backdrop?.remove();
      backdrop = dialog = null;
      saveButton.focus({ preventScroll: true });
      game.input.reset();
      resetControls?.();
      if (confirm) save();
    }

    function openPrompt() {
      if (dialog || !game?.paused || game.over || !game.sim.world.player.alive) return;
      game.input.reset();
      resetControls?.();
      dialog = document.createElement('dialog');
      dialog.id = 'emberwake-checkpoint-dialog';
      dialog.lang = document.documentElement.lang;
      dialog.setAttribute('aria-labelledby', 'emberwake-checkpoint-question');
      dialog.style.cssText = 'position:fixed;inset:0;margin:auto;width:max-content;height:max-content;' +
        'padding:1.4rem 2rem;color:#261b11;background:#e8d9b5;border:2px solid #583e24;' +
        'border-radius:.4rem;text-align:center;z-index:2147483647';
      const question = document.createElement('h2');
      question.id = 'emberwake-checkpoint-question';
      question.textContent = label('是否存档', 'Save game?');
      question.style.margin = '0 0 1rem';
      dialog.appendChild(question);
      for (const [answer, confirm] of [[label('是', 'Yes'), true], [label('否', 'No'), false]]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = answer;
        button.style.cssText = 'margin:0 .4rem;padding:.35rem 1.1rem;font:inherit;cursor:pointer';
        button.onclick = () => closePrompt(confirm);
        dialog.appendChild(button);
      }
      dialog.addEventListener('cancel', event => { event.preventDefault(); closePrompt(false); });
      document.body.appendChild(dialog);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else {
        backdrop = document.createElement('div');
        backdrop.style.cssText = 'position:fixed;inset:0;background:#0005;z-index:2147483646';
        dialog.before(backdrop);
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('open', '');
      }
      dialog.querySelector('button').focus();
    }

    function switchAnswer() {
      const [yes, no] = dialog.querySelectorAll('button');
      (document.activeElement === yes ? no : yes).focus();
    }

    function keydown(event) {
      if (dialog) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) {
          if (event.code === 'Escape') closePrompt(false);
          else if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') {
            closePrompt(document.activeElement === dialog.querySelector('button'));
          } else if (event.code === 'Tab' || event.code.startsWith('Arrow')) switchAnswer();
        }
        return;
      }
      if (!game?.paused || !saveButton || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Tab') {
        // The original gameplay listener consumes Tab. While paused, cycle
        // the actual pause controls, including the save button and sliders.
        event.preventDefault();
        event.stopImmediatePropagation();
        const controls = menuButtons(saveButton.closest('.ew-screen--pause'));
        const index = controls.indexOf(document.activeElement);
        const direction = event.shiftKey ? -1 : 1;
        const next = index < 0 ? (saveButton.disabled ? controls[0] : saveButton)
          : controls[(index + direction + controls.length) % controls.length];
        next?.focus();
      } else if (event.target === saveButton &&
          ['Enter', 'NumpadEnter', 'Space'].includes(event.code)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) openPrompt();
      }
    }
    window.addEventListener('keydown', keydown, true);
    return {
      beforeFrame(current) {
        if (game !== current) {
          if (dialog) closePrompt(false);
          game = current;
          addSaveButton();
          checkpoint = null;
          deaths = game.sim.stats.deaths;
          if (continueFrom) {
            const pending = continueFrom;
            continueFrom = null;
            restoreCheckpoint(pending);
          }
          startAutosave(game);
        }
        if (game.paused && saveButton) saveButton.disabled = !game.sim.world.player.alive;
        if (!game.paused && saveStatus && !saveStatus.hidden) {
          saveStatus.hidden = true;
          saveStatus.textContent = '';
        }
        return !dialog;
      },
      afterFrame(current) {
        if (checkpoint && (current.sim.over || !current.sim.world.player.alive ||
            current.sim.stats.deaths > deaths)) restoreCheckpoint(checkpoint);
        deaths = current.sim.stats.deaths;
      },
      handleController(down, pressed) {
        if (!dialog) return false;
        if (pressed('B') || pressed('START')) closePrompt(false);
        else if (pressed('A')) closePrompt(document.activeElement === dialog.querySelector('button'));
        else if (['LEFT', 'RIGHT', 'UP', 'DOWN'].some(pressed)) switchAnswer();
        return true;
      },
    };
  }

  // Emberwake 4243102677 does not expose its RNG state. Each method on an original
  // stream makes exactly one draw. Count calls after world generation so a fresh
  // simulation of the same seed can advance the original streams to the checkpoint.
  const checkpointRuns = new WeakMap();
  const trackedViews = new WeakSet();
  const checkpointVersion = '4243102677:1';

  function trackCheckpointRun(sim, seed, savedDraws) {
    if (checkpointRuns.has(sim)) return;
    const draws = {};
    for (const [name, rng] of Object.entries(sim.rng)) {
      const count = savedDraws ? savedDraws[name] : 0;
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid random stream');
      for (let i = 0; i < count; i++) rng.next();
      draws[name] = count;
      for (const [method, call] of Object.entries(rng)) {
        rng[method] = (...args) => {
          draws[name]++;
          return call(...args);
        };
      }
    }
    checkpointRuns.set(sim, { seed, draws });
  }

  function installCheckpointTracking(WorldView) {
    if (trackedViews.has(WorldView)) return;
    const buildNature = WorldView.prototype.buildNature;
    WorldView.prototype.buildNature = function (seed) {
      trackCheckpointRun(this.sim, seed);
      return buildNature.call(this, seed);
    };
    trackedViews.add(WorldView);
  }

  function saveGame(game) {
    const { sim, engine, router } = game;
    const run = checkpointRuns.get(sim);
    if (!run || sim.over || !sim.world.player.alive || game.over) throw new Error('No active run');
    // Terrain and its functions come from the seed. The grid points directly to the
    // world's entity objects. Clone the following graph together to retain aliases.
    const { rng, terrain, diff, grid, flow, spatial, inv, ...state } = sim;
    const { yaw, goalYaw, distance, goalDistance } = engine.cameraRig;
    return structuredClone({
      version: checkpointVersion, seed: run.seed, draws: run.draws,
      difficulty: sim.difficulty, hero: sim.progress.hero, state,
      inventory: { ...inv }, grid: { node: grid.node, building: grid.building },
      flow: { dist: flow.dist, next: flow.next, dirty: flow.dirty, hpChanged: flow.hpChanged,
        lastCompute: flow.lastCompute, computeCount: flow.computeCount },
      camera: { yaw, goalYaw, distance, goalDistance },
      aim: game.aim, mark: game.mark, guardRingFor: game.guardRingFor,
      bossNight: router.bossNight, beams: [...game.view.beams.keys()],
    });
  }

  function restoreCheckpointSim(GameSim, data) {
    if (data?.version !== checkpointVersion || !Number.isInteger(data.seed)
        || !data.state?.world?.player?.alive || data.state.over
        || data.state.progress?.hero !== data.hero || data.state.difficulty !== data.difficulty) {
      throw new Error('Invalid Emberwake checkpoint');
    }
    const sim = new GameSim({ seed: data.seed, difficulty: data.difficulty, hero: data.hero });
    // Isolate the stored checkpoint from the resumed game, including repeated restores.
    const { state, inventory, grid, flow } = structuredClone({
      state: data.state, inventory: data.inventory, grid: data.grid, flow: data.flow,
    });
    Object.assign(sim, state);
    Object.assign(sim.inv, inventory);
    Object.assign(sim.grid, grid);
    Object.assign(sim.flow, flow);
    sim.spatial.rebuild(sim.mobs);
    trackCheckpointRun(sim, data.seed, data.draws);
    return sim;
  }

  function loadGame(game, data) {
    const sim = restoreCheckpointSim(game.sim.constructor, data);
    const { engine, ui, router } = game;
    const WorldView = game.view.constructor;
    game.dispose(); // abort chat, remove the old build ghost and dispose the old scene models
    game.sim = sim;
    game.difficulty = sim.difficulty;
    game.build.sim = game.chat.sim = router.sim = sim;
    game.view = router.view = new WorldView(engine, sim, data.seed);
    game.modelFor = game.view.modelFor.bind(game.view);
    game.picker.heightAt = engine.heightAt;
    game.picker.drapeAt = engine.drapeAt;

    for (const node of sim.world.nodes.values()) {
      if (node.type === 'chest' && node.state !== 'full') game.view.nodes.get(node.id).chest.play('open');
    }
    game.view.sync(0);
    for (const hero of sim.world.heroes.values()) {
      if (hero.state === 'fallen') game.view.heroes.get(hero.id).model.root.visible = false;
    }
    for (const id of data.beams) {
      const item = sim.world.pickups.get(id)?.what.item;
      if (item) game.view.addBeam(id, item.rarity);
    }
    game.paused = game.over = game.chatting = false;
    game.selection = game.altarId = game.hover = null;
    game.speech.clear();
    Object.assign(game.aim, data.aim);
    Object.assign(game.mark, data.mark);
    game.guardRingFor = data.guardRingFor;
    game.input.reset();
    ui.closePanel();
    ui.showScreen('none');
    Object.assign(engine.cameraRig, data.camera, { started: false });
    game.feedEngine();
    router.bossNight = data.bossNight;
    router.syncMusic(sim.world.clock.phase, sim.world.clock.night);
    game.feedAudio();
    ui.update(game.uiState(), 0);
  }

  const directions = { UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' };
  const padButtons = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LS', 'RS',
    'UP', 'DOWN', 'LEFT', 'RIGHT'];
  const shortcuts = { B: 'KeyB', X: 'KeyC', LB: 'KeyQ', RB: 'KeyE', LT: 'KeyV', RT: 'KeyR',
    LS: 'KeyG', RS: 'KeyX', SELECT: 'KeyN' };
  let last = new Set(), blocked = new Set(), source = '', seenSource = false;
  let mode = null, selection = null, pointerMode = false, cursor = null, pointerTarget = null;
  let x = innerWidth / 2, y = innerHeight / 2, yPressedAt = null, repeatAt = 0, lastTime = 0;
  let requireNeutral = false, blurred = false;
  const held = new Set();
  const physicalKeys = new Set();

  function sample() {
    const room = window.PlayLinkGameRoom?.poll();
    const down = new Set(Object.keys(room?.buttons || {}).filter(name => room.buttons[name]));
    if (room?.connected || room?.cancelled) {
      return { down, source: room.source || (room.connected ? 'room' : ''), cancelled: room.cancelled };
    }
    const pad = window.PlayLinkGamepad.getGamepads().find(p => p?.connected && p.mapping === 'standard');
    if (pad) {
      padButtons.forEach((name, i) => { if (pad.buttons[i]?.pressed) down.add(name); });
      if (pad.axes[0] < -0.4) down.add('LEFT');
      if (pad.axes[0] > 0.4) down.add('RIGHT');
      if (pad.axes[1] < -0.4) down.add('UP');
      if (pad.axes[1] > 0.4) down.add('DOWN');
    }
    return { down, source: pad ? 'pad:' + pad.index + ':' + pad.id : '' };
  }

  // Only synthesize input for changes owned by this adapter. Real keyboard,
  // mouse, and chat events continue through the original game's listeners.
  function key(code, pressed) {
    if (physicalKeys.has(code)) return;
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    document.body.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup',
      { key, code, bubbles: true, cancelable: true }));
  }

  function tap(code) { key(code, true); key(code, false); }

  function setHeld(wanted) {
    for (const code of held) {
      if (!wanted.has(code)) { key(code, false); held.delete(code); }
    }
    for (const code of wanted) {
      if (!held.has(code)) { key(code, true); held.add(code); }
    }
  }

  function showCursor(left, top) {
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.setAttribute('aria-hidden', 'true');
      cursor.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:12px;height:12px;' +
        'border:2px solid white;box-shadow:0 0 0 2px #242424;border-radius:50%;transform:translate(-50%,-50%)';
      document.body.appendChild(cursor);
    }
    x = Math.max(1, Math.min(innerWidth - 1, left));
    y = Math.max(1, Math.min(innerHeight - 1, top));
    cursor.style.left = x + 'px';
    cursor.style.top = y + 'px';
    cursor.hidden = false;
  }

  function pointer(type, target, button, buttons) {
    target.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', isPrimary: true,
      clientX: x, clientY: y, button, buttons, bubbles: true, cancelable: true }));
  }

  function releasePointer() {
    if (pointerTarget) pointer('pointerup', pointerTarget.isConnected ? pointerTarget : document.body, 0, 0);
    pointerTarget = null;
  }

  function clear() {
    setHeld(new Set());
    releasePointer();
    if (cursor) cursor.hidden = true;
    pointerMode = false;
    selection = mode = null;
    yPressedAt = null;
  }

  function cancel() {
    clear();
    requireNeutral = true;
  }

  function menuButtons(scope) {
    const buttons = Array.from(scope.querySelectorAll('button:enabled,input:enabled,textarea:enabled'));
    if (scope.matches('.ew-flyout')) {
      const group = scope.matches('.ew-panel--build') ? 'build' : 'craft';
      buttons.push(...document.querySelectorAll('.ew-rail__group--' + group + ' .ew-rail__tab'));
    }
    return buttons.filter(el => el.getClientRects().length);
  }

  function select(el) {
    selection = el;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = el.getBoundingClientRect();
    showCursor(rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  function menu(scope, down, pressed, now) {
    const dir = Object.keys(directions).find(name => down.has(name));
    if (![...down].some(pressed) && !(dir && now >= repeatAt)) return;
    const buttons = menuButtons(scope);
    const title = scope.matches('.ew-screen--title');
    const heroes = scope.querySelector('.ew-title__heroes:not([hidden])');
    const primary = heroes?.querySelector('.ew-btn--primary') || scope.querySelector('.ew-btn--primary');
    if (!buttons.includes(selection)) {
      select(buttons.includes(primary) ? primary : buttons.find(el => el.matches('.ew-row')) || buttons[0]);
    }
    if (dir && (pressed(dir) || now >= repeatAt)) {
      const step = dir === 'LEFT' || dir === 'UP' ? -1 : 1;
      if (selection?.type === 'range' && (dir === 'LEFT' || dir === 'RIGHT')) {
        selection.stepUp(step * 5);
        selection.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (buttons.length) {
        select(buttons[(buttons.indexOf(selection) + step + buttons.length) % buttons.length]);
      }
      repeatAt = now + (pressed(dir) ? 350 : 135);
    }
    if (pressed('B') || (pressed('START') && !title)) {
      if (!title) tap('Escape');
      else if (scope.querySelector('.ew-title__side:not(.ew-title__heroes):not([hidden])')) scope.querySelector('.ew-title__help').click();
      else select(scope.querySelector('.ew-title__menu .ew-btn--primary'));
    } else if (pressed('X') && selection?.matches('[data-right-click]')) {
      selection.dispatchEvent(new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true }));
    } else if (pressed('A') || pressed('START')) {
      const target = pressed('START') && primary ? primary : selection;
      const choseBuilding = target?.matches('.ew-panel--build .ew-row');
      target?.click();
      if (choseBuilding) {
        // The original only shows its build strip once the pointer reaches the
        // ground. A mouse last used over the HUD would otherwise hide it.
        showCursor(innerWidth / 2, innerHeight / 2);
        pointer('pointermove', document.querySelector('#game canvas'), -1, 0);
      }
      if (title && !heroes) {
        const start = scope.querySelector('.ew-title__heroes:not([hidden]) .ew-btn--primary');
        if (start) select(start);
      }
    }
  }

  function point(down, pressed, dt) {
    const dx = Number(down.has('RIGHT')) - Number(down.has('LEFT'));
    const dy = Number(down.has('DOWN')) - Number(down.has('UP'));
    const stride = dt * Math.min(innerWidth, innerHeight) * 0.65 / (Math.hypot(dx, dy) || 1);
    showCursor(x + dx * stride, y + dy * stride);
    const hit = document.elementFromPoint(x, y);
    if (!hit) return;
    pointer('pointermove', hit, -1, pointerTarget ? 1 : 0);
    if (pressed('A')) {
      const control = hit.closest('button,input,textarea');
      if (control) control.click();
      else {
        pointerTarget = hit;
        pointer('pointerdown', hit, 0, 1);
      }
    }
    if (!down.has('A')) releasePointer();
    if (pressed('X')) {
      pointer('pointerdown', hit, 2, 2);
      hit.dispatchEvent(new MouseEvent('contextmenu', { button: 2, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      pointer('pointerup', hit, 2, 0);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const room = window.PlayLinkGameRoom;
    const ui = document.getElementById('ui');
    const screen = ui?.dataset.screen;
    room?.setPlaying?.(screen === 'none');
    const sampleFrame = sample();
    const down = sampleFrame.down;
    if (requireNeutral || sampleFrame.cancelled || (seenSource && sampleFrame.source !== source)) {
      clear();
      blocked = new Set(down);
      requireNeutral = false;
    }
    source = sampleFrame.source;
    if (source) seenSource = true;
    for (const name of blocked) {
      if (!down.has(name)) blocked.delete(name);
      down.delete(name);
    }
    if (blurred || document.hidden || !screen) {
      blocked = new Set([...blocked, ...down]);
      return;
    }
    if (!down.size && !last.size) return;
    const dt = Math.min((now - lastTime) / 1000, 0.08);
    lastTime = now;
    const previous = last;
    last = down;
    const pressed = name => down.has(name) && !previous.has(name);

    if (checkpoints?.handleController(down, pressed)) {
      clear();
      for (const button of down) blocked.add(button);
      return;
    }

    const panel = ui.querySelector('.ew-panel:not([hidden])');
    const scope = screen === 'none' ? panel : ui.querySelector('.ew-screen:not([hidden])');
    const placing = !scope && ui.querySelector('.ew-buildbar:not([hidden])');
    const nextMode = scope || (placing ? 'build' : 'play');
    if (mode !== nextMode) {
      setHeld(new Set());
      releasePointer();
      selection = null;
      pointerMode = false;
      yPressedAt = null;
      if (cursor) cursor.hidden = true;
      if (mode !== null) {
        for (const name of down) if (previous.has(name)) { blocked.add(name); down.delete(name); }
      }
      mode = nextMode;
      if (placing) { x = innerWidth / 2; y = innerHeight / 2; }
    }
    if (scope) {
      menu(scope, down, pressed, now);
      return;
    }
    if (pressed('Y')) yPressedAt = now;
    if (down.has('Y') && yPressedAt !== null && now - yPressedAt >= 420) {
      pointerMode = !pointerMode;
      x = innerWidth / 2; y = innerHeight / 2;
      yPressedAt = null;
      if (cursor) cursor.hidden = !pointerMode;
    }
    if (!down.has('Y') && yPressedAt !== null) {
      yPressedAt = null;
      tap('KeyI');
    }
    if (pressed('START')) { tap('Escape'); return; }
    if (placing || pointerMode) {
      setHeld(new Set());
      if (pressed('B')) {
        if (placing) tap('Escape');
        pointerMode = false;
        if (cursor) cursor.hidden = true;
        releasePointer();
      } else point(down, pressed, dt);
      return;
    }
    const wanted = new Set(Object.entries(directions).filter(([name]) => down.has(name)).map(([, code]) => code));
    if (down.has('A')) wanted.add('Space');
    setHeld(wanted);
    for (const [name, code] of Object.entries(shortcuts)) if (pressed(name)) tap(code);
  }

  addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    physicalKeys.add(e.code);
    if (mode !== null) cancel();
  }, true);
  addEventListener('keyup', e => {
    if (!e.isTrusted) return;
    physicalKeys.delete(e.code);
    // Upstream stores one held flag per key. When a physical key is let go
    // first, restore the controller's hold after upstream handles the keyup.
    if (held.has(e.code)) setTimeout(() => { if (held.has(e.code)) key(e.code, true); }, 0);
  }, true);
  for (const type of ['pointerdown', 'pointermove']) {
    addEventListener(type, e => { if (e.isTrusted && mode !== null) cancel(); }, true);
  }
  addEventListener('blur', () => { blurred = true; physicalKeys.clear(); cancel(); });
  addEventListener('focus', () => { blurred = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  addEventListener('pagehide', cancel);
  // Deferred scripts may already be running before DOMContentLoaded. At that
  // point the complete module entry and its import map are present.
  const attach = () => attachCheckpoints().catch(error => console.warn('Emberwake 存档初始化失败', error));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach, { once: true });
  else attach();
  requestAnimationFrame(frame);
})();
