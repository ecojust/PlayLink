/*
MIT License

Copyright (c) 2026 桔子桑
Copyright (c) 2026 Gathin
Copyright (c) 2026 mclhm8182

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Game-side input for PlayLink web games. Load as a classic script before the game.
(() => {
  'use strict';
  const indexes = {UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, START: 9, A: 0, B: 1, X: 2, Y: 3};
  const keys = Object.freeze(Object.keys(indexes));

  // Android Game Kit exposes a synchronous, pulse-consuming Java interface. Share its
  // samples between SDK subscribers and games that still poll the original interface.
  function adaptGameKit(host) {
    if (!host || typeof host.snapshot !== 'function' || typeof host.getInfo !== 'function') return null;
    const listeners = new Set();
    let pending = new Map();
    const flags = ['a', 'b', 'buttonX', 'buttonY', 'start', 'select'];
    let frame, lastText, state = {revision: -1, players: [], connections: 0};

    function sample() {
      const text = host.snapshot();
      if (text === lastText) return;
      const raw = JSON.parse(text);
      if (!Array.isArray(raw.players)) return;
      const players = raw.players.map(p => ({...p, transport: p.transport || 'phone',
        controllerId: p.controllerId ?? 'phone-' + p.id,
        buttons: p.buttons || {UP: p.y < -.5, DOWN: p.y > .5, LEFT: p.x < -.5, RIGHT: p.x > .5,
          A: !!p.a, B: !!p.b, X: !!p.buttonX, Y: !!p.buttonY, START: !!p.start}
      }));
      const nextPending = new Map();
      for (const p of players) {
        if (!p.connected || raw.inputActive === false || p.inputActive === false) continue;
        const old = state.players.find(previous => previous.id === p.id);
        const same = old?.connected && old.controllerId === p.controllerId && old.transport === p.transport &&
          old.session === p.session && old.cancelSeq === p.cancelSeq;
        const taps = (same && pending.get(p.id)) || new Set();
        for (const key of keys) if (p.buttons[key] && !(same && old.buttons[key])) taps.add(key);
        for (const key of flags) if (p[key] && !(same && old[key])) taps.add(key);
        if (taps.size) nextPending.set(p.id, taps);
      }
      pending = nextPending;
      lastText = text;
      state = {...raw, players, revision: state.revision + 1, inputEnabled: raw.inputActive !== false};
      for (const listener of listeners) listener(state);
    }

    function snapshot() {
      sample();
      const players = state.players.map(p => {
        const taps = pending.get(p.id);
        if (!taps) return p;
        const player = {...p, buttons: {...p.buttons}};
        for (const key of taps) {
          if (keys.includes(key)) player.buttons[key] = true;
          else player[key] = true;
        }
        if (p.transport === 'wifi') {
          player.x ||= Number(!!player.buttons.RIGHT) - Number(!!player.buttons.LEFT);
          player.y ||= Number(!!player.buttons.DOWN) - Number(!!player.buttons.UP);
        }
        return player;
      });
      pending.clear();
      return JSON.stringify({...state, players});
    }

    window.PureGameHost = Object.freeze({snapshot, getInfo: () => host.getInfo(),
      publish: value => host.publish(value), exit: () => host.exit()});
    function poll() {
      sample();
      if (listeners.size) frame = requestAnimationFrame(poll);
    }
    return function subscribe(listener) {
      sample();
      listener(state);
      listeners.add(listener);
      if (listeners.size === 1) frame = requestAnimationFrame(poll);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) cancelAnimationFrame(frame);
      };
    };
  }

  const subscribeGameKit = adaptGameKit(window.PureGameHost);

  function saveKey(gameId, slot) {
    if (typeof gameId !== 'string' || !gameId.trim() || typeof slot !== 'string' || !slot.trim()) {
      throw new TypeError('Expected a game ID and a save slot');
    }
    return 'puretv:save:' + JSON.stringify([gameId, slot]);
  }

  function readSave(gameId, slot) {
    try {
      const saved = window.localStorage.getItem(saveKey(gameId, slot));
      return saved === null ? null : JSON.parse(saved);
    } catch {
      return null;
    }
  }

  function writeSave(gameId, slot, value) {
    try {
      const key = saveKey(gameId, slot);
      const saved = JSON.stringify(value);
      if (saved === undefined) return false;
      window.localStorage.setItem(key, saved);
      return true;
    } catch {
      return false;
    }
  }

  let autosaveInstances = 0;
  const fallbackSaves = new Map();
  let fallbackSaveUI, fallbackSaveReady = false;

  function renderFallbackSaves() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    if (!document.body) {
      if (!fallbackSaveReady) {
        fallbackSaveReady = true;
        document.addEventListener?.('DOMContentLoaded', renderFallbackSaves, {once: true});
      }
      return;
    }
    const records = Array.from(fallbackSaves.values());
    const current = records.filter(record => ['saving', 'loading'].includes(record.detail.status)).at(-1) || records.at(-1);
    if (!fallbackSaveUI && current) {
      const node = document.createElement('div');
      node.setAttribute('data-playlink-save-status', '');
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      node.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:9px;padding:10px 14px;border-radius:9px;background:rgba(16,24,32,.94);color:#fff;font:14px/1.4 system-ui,sans-serif;box-shadow:0 3px 16px #0006;pointer-events:none;max-width:calc(100vw - 24px);box-sizing:border-box;';
      const root = node.attachShadow?.({mode: 'open'}) || node;
      const style = document.createElement('style');
      style.textContent = '[data-playlink-save-spinner]{display:inline-block;width:13px;height:13px;flex:none;box-sizing:border-box;border:2px solid #ffffff5c;border-top-color:#fff;border-radius:50%;animation:playlink-save-spin .7s linear infinite}@keyframes playlink-save-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){[data-playlink-save-spinner]{animation:none}}';
      const spinner = document.createElement('span');
      spinner.setAttribute('data-playlink-save-spinner', '');
      spinner.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.setAttribute('data-playlink-save-label', '');
      root.append(style, spinner, label);
      document.body.append(node);
      fallbackSaveUI = {node, spinner, label};
    }
    if (!fallbackSaveUI) return;
    const {node, spinner, label} = fallbackSaveUI;
    node.hidden = !current;
    node.style.display = current ? 'flex' : 'none';
    if (!current) { node.setAttribute('aria-busy', 'false'); return; }
    const {status, operation} = current.detail;
    const busy = status === 'saving' || status === 'loading';
    const english = /^en(?:-|$)/i.test(document.documentElement?.lang || '');
    const text = english ? {saving:'Saving…', saved:'Saved', loading:'Loading…', loaded:'Loaded',
      error:operation === 'load' ? 'Could not load save' : 'Could not save'} :
      {saving:'正在保存…', saved:'已保存', loading:'正在读取存档…', loaded:'存档已读取',
        error:operation === 'load' ? '读取存档失败' : '保存失败'};
    node.setAttribute('aria-busy', String(busy));
    spinner.hidden = !busy;
    spinner.style.display = busy ? 'inline-block' : 'none';
    label.textContent = text[status];
  }

  function fallbackSaveStatus(detail, claimed) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const remove = id => {
      const record = fallbackSaves.get(id);
      if (record?.timer !== undefined) clearTimeout(record.timer);
      fallbackSaves.delete(id);
    };
    if (claimed) {
      // A shell that loads after the game can take over an already visible status.
      for (const [id, record] of fallbackSaves) {
        if (record.detail.gameId === detail.gameId && record.detail.slot === detail.slot) remove(id);
      }
    } else {
      const busy = detail.status === 'saving' || detail.status === 'loading';
      if (busy) {
        for (const [id, record] of fallbackSaves) {
          if (record.detail.gameId === detail.gameId && record.detail.slot === detail.slot &&
              !['saving', 'loading'].includes(record.detail.status)) remove(id);
        }
      }
      remove(detail.operationId);
      if (['saving', 'loading', 'saved', 'loaded', 'error'].includes(detail.status)) {
        const record = {detail};
        fallbackSaves.set(detail.operationId, record);
        if (detail.status === 'saved' || detail.status === 'loaded') {
          record.timer = setTimeout(() => {
            if (fallbackSaves.get(detail.operationId) === record) {
              remove(detail.operationId);
              renderFallbackSaves();
            }
          }, 1500);
        }
      }
      // Retain errors until a new operation for that slot, without accumulating
      // unlimited completed slots in a long-running game hub.
      for (const [id, record] of fallbackSaves) {
        if (fallbackSaves.size <= 32) break;
        if (!['saving', 'loading'].includes(record.detail.status)) remove(id);
      }
    }
    renderFallbackSaves();
  }

  /** Opt-in scheduling: each game supplies its own snapshot and restore rules. */
  function createAutosave({gameId, slot = 'auto', capture, restore, persist, read,
    ready = () => true, intervalMs = 30000, onStatus} = {}) {
    const key = saveKey(gameId, slot);
    if (typeof capture !== 'function' || typeof ready !== 'function' ||
        (restore !== undefined && typeof restore !== 'function') ||
        (persist !== undefined && typeof persist !== 'function') ||
        (read !== undefined && typeof read !== 'function') ||
        !Number.isFinite(intervalMs) || intervalMs < 1000 || intervalMs > 2147483647) {
      throw new TypeError('Expected snapshot callbacks and an autosave interval of at least 1000 ms');
    }
    const id = 'autosave-' + (++autosaveInstances);
    let sequence = 0, timer, stopped = false, paused = false, pageSuspended = false, active;

    function status(operation, value, error) {
      if (operation.cancelled && value !== 'cancelled') return;
      operation.finished = value !== 'saving' && value !== 'loading';
      const detail = Object.freeze({type: 'playlink:save-status', gameId, slot,
        operation: operation.kind, operationId: operation.id, status: value, reason: operation.reason,
        ...(error ? {error: String(error.message || error)} : {})});
      // An observer failure must never turn a completed write into a failed save.
      try { onStatus?.(detail); } catch { /* Status callbacks do not own persistence. */ }
      if (operation.cancelled && value !== 'cancelled') return;
      let claimed = false;
      try {
        if (typeof CustomEvent === 'function') {
          const event = new CustomEvent('playlink:save-status', {detail, cancelable: true});
          window.dispatchEvent?.(event);
          claimed = event.defaultPrevented;
        }
      } catch { /* Saving also works without a DOM or status UI. */ }
      if (!operation.cancelled || value === 'cancelled') {
        try { fallbackSaveStatus(detail, claimed); } catch { /* UI cannot change save results. */ }
      }
    }

    function clearTimer() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    }

    function schedule() {
      clearTimer();
      if (stopped || paused || pageSuspended) return;
      timer = setTimeout(() => {
        timer = undefined;
        void saveNow('timer');
        schedule();
      }, intervalMs);
    }

    function run(kind, reason, work) {
      if (stopped || pageSuspended) return Promise.resolve(null);
      if (active) return active.kind === kind ? active.promise : Promise.resolve(null);
      const operation = {kind, reason, id: id + '-' + (++sequence), cancelled: false, promise: null};
      active = operation;
      // Deferring callbacks by a microtask establishes the shared promise before a
      // status listener or game callback can ask to save again.
      operation.promise = Promise.resolve().then(async () => {
        try {
          if (stopped || operation.cancelled) return null;
          return await work(operation);
        }
        catch (error) {
          if (!stopped && !operation.cancelled) status(operation, 'error', error);
          return stopped || operation.cancelled ? null : false;
        } finally {
          if (active === operation) active = undefined;
        }
      });
      return operation.promise;
    }

    function saveNow(reason = 'manual') {
      return run('save', String(reason), async operation => {
        if (ready() !== true) return null;
        status(operation, 'saving');
        if (stopped || operation.cancelled) return null;
        const value = await capture();
        if (stopped || operation.cancelled) return null;
        if (value === null || value === undefined || ready() !== true) {
          status(operation, 'skipped');
          return null;
        }
        if (persist) {
          if (await persist(value) !== true) throw new Error('Save was not committed');
        } else {
          // Serialize exactly once before storage so a mutable game object cannot
          // change between serialization and commit. Null is never an autosave.
          const text = JSON.stringify(value);
          if (text === undefined || text === 'null') throw new Error('Snapshot is not valid save data');
          window.localStorage.setItem(key, text);
        }
        if (stopped || operation.cancelled) return null;
        status(operation, 'saved');
        return true;
      });
    }

    function load() {
      return run('load', 'load', async operation => {
        if (typeof restore !== 'function') throw new Error('No restore callback was registered');
        status(operation, 'loading');
        if (stopped || operation.cancelled) return null;
        let value;
        if (read) value = await read();
        else {
          const text = window.localStorage.getItem(key);
          value = text === null ? null : JSON.parse(text);
        }
        if (stopped || operation.cancelled) return null;
        if (value === null || value === undefined) {
          status(operation, 'empty');
          return null;
        }
        if (await restore(value) === false) throw new Error('Save was not restored');
        if (stopped || operation.cancelled) return null;
        status(operation, 'loaded');
        return true;
      });
    }

    function cancelActive() {
      if (!active || active.cancelled || active.finished) return;
      active.cancelled = true;
      status(active, 'cancelled');
    }

    function pagehide() {
      pageSuspended = true;
      clearTimer();
      cancelActive();
    }
    function pageshow() {
      pageSuspended = false;
      schedule();
    }
    window.addEventListener?.('pagehide', pagehide);
    window.addEventListener?.('pageshow', pageshow);
    schedule();
    return Object.freeze({saveNow, load,
      pause() { paused = true; clearTimer(); },
      resume() { if (!stopped) { paused = false; schedule(); } },
      stop() {
        if (stopped) return;
        stopped = true;
        clearTimer();
        cancelActive();
        window.removeEventListener?.('pagehide', pagehide);
        window.removeEventListener?.('pageshow', pageshow);
      }
    });
  }

  function managerOrigin(origin) {
    return ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'].includes(origin) ||
      /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
  }

  // A managed game gets one authoritative sample from the client. Keep its analog
  // axes and extended buttons available to ports with their own driving/aiming maps.
  const nativePads = typeof navigator !== 'undefined' && navigator.getGamepads?.bind(navigator);
  let managedGamepads = false, managedPads = [], rawFocused = true, managerInputActive;
  let nativeFacadeInstalled = false, exclusiveSystemReader = false;
  window.addEventListener?.('blur', () => { rawFocused = false; });
  window.addEventListener?.('focus', () => { rawFocused = true; });

  function installNativeGamepadFacade() {
    if (nativeFacadeInstalled || typeof navigator === 'undefined') return;
    // Upstream games often call the browser API directly. Once this client owns
    // the input, give those callers the same calibrated axes/buttons as the SDK.
    // The original bound getter above remains the standalone fallback.
    const read = () => managedGamepads && exclusiveSystemReader ? [] : getGamepads();
    try {
      Object.defineProperty(navigator, 'getGamepads', {value: read, configurable: true, writable: true});
    } catch {
      try { navigator.getGamepads = read; } catch { return; }
    }
    nativeFacadeInstalled = navigator.getGamepads === read;
  }

  function rememberGamepads(state) {
    managedGamepads = state.systemGamepads === true;
    if (managedGamepads) installNativeGamepadFacade();
    managedPads = managedGamepads ? state.players.filter(p => p.connected && p.transport === 'gamepad' &&
      p.gamepad?.mapping === 'standard' && Number.isSafeInteger(p.gamepad.index) &&
      p.gamepad.index >= 0 && p.gamepad.index < 32 && Array.isArray(p.gamepad.buttons) &&
      Array.isArray(p.gamepad.axes)).map(p => ({...p.gamepad, connected: true,
        inputActive: state.inputEnabled !== false && p.inputActive !== false})) : [];
  }

  // Only analog game input is shaped. Menu/action readers use the original axes,
  // and mouse/keyboard events never pass through this transform.
  const sensitivityParams = typeof URLSearchParams !== 'undefined' && typeof location !== 'undefined'
    ? new URLSearchParams(location.search) : {get: () => null};
  const sensitivityValue = key => {
    const value = Number(sensitivityParams.get(key) || 1);
    return Number.isFinite(value) ? Math.max(.25, Math.min(2, value)) : 1;
  };
  const sensitivity = Object.freeze({
    move: sensitivityValue('playlinkMoveSensitivity'),
    aim: sensitivityValue('playlinkAimSensitivity'),
  });
  function shapeGamepad(pad) {
    if (!pad || (sensitivity.move === 1 && sensitivity.aim === 1)) return pad;
    const axes = Array.from(pad.axes);
    for (const [index, gain] of [[0, sensitivity.move], [2, sensitivity.aim]]) {
      if (gain === 1 || index >= axes.length) continue;
      const length = Math.hypot(axes[index] || 0, axes[index + 1] || 0);
      // Do not amplify small resting-stick noise when increasing sensitivity.
      if (length <= .15) {
        axes[index] = 0;
        if (index + 1 < axes.length) axes[index + 1] = 0;
        continue;
      }
      // Shape travel radially so absolute-aim games retain the stick's direction.
      // Diagonal full travel stays at its original maximum, including square gates.
      const scale = length > 0 && length < 1 ? Math.pow(length, 1 / gain) / length : 1;
      axes[index] *= scale;
      if (index + 1 < axes.length) axes[index + 1] *= scale;
    }
    return {id: pad.id, index: pad.index, mapping: pad.mapping, connected: pad.connected,
      timestamp: pad.timestamp, buttons: pad.buttons, vibrationActuator: pad.vibrationActuator, axes};
  }
  function getSensitivity() { return sensitivity; }
  function getGamepads(raw = false) {
    if (managedGamepads) {
      const pads = [];
      const active = rawFocused && managerInputActive !== false && !(typeof document !== 'undefined' && document.hidden);
      for (const pad of managedPads) {
        const enabled = active && pad.inputActive;
        pads[pad.index] = {...pad, axes: pad.axes.map(value => enabled ? value : 0),
          buttons: pad.buttons.map(button => ({...button,
            pressed: enabled && button.pressed === true, touched: enabled && button.touched === true,
            value: enabled ? button.value : 0}))};
      }
      return Array.from(pads, pad => pad ? (raw ? pad : shapeGamepad(pad)) : null);
    }
    try { return nativePads ? Array.from(nativePads(), pad => raw ? pad : shapeGamepad(pad)) : []; }
    catch { return []; }
  }

  if (sensitivity.move !== 1 || sensitivity.aim !== 1) installNativeGamepadFacade();

  // Hybrid ports keep their analog driving/aiming map and use this only for menus.
  // Sample every frame, including gameplay, so a held pause/confirm never becomes
  // a second action on the next screen. Filter only buttons consumed by a menu.
  function createMenuReader() {
    let previous = {}, identities = '';
    const blocked = new Map();
    const menuButtons = new Set(Object.values(indexes));
    const identity = pad => JSON.stringify([pad.index, pad.id]);
    function sample(frame, menu) {
      const pads = getGamepads(true).filter(pad => pad?.connected && pad.mapping === 'standard');
      const currentIdentities = pads.map(identity).join('|');
      if (currentIdentities !== identities) { previous = {}; blocked.clear(); identities = currentIdentities; }
      const buttons = Object.fromEntries(keys.map(key => [key, false]));
      const active = rawFocused && !document.hidden && !frame.cancelled;
      for (const pad of pads) {
        const id = identity(pad), held = blocked.get(id) || new Set();
        blocked.set(id, held);
        pad.buttons.forEach((button, index) => {
          const down = button.pressed === true || button.value > .5;
          if (!down) held.delete(index);
          else if (menuButtons.has(index) && (menu || !active)) held.add(index);
        });
        for (const key of keys) buttons[key] ||= pad.buttons[indexes[key]]?.pressed === true;
        buttons.LEFT ||= pad.axes[0] < -.5; buttons.RIGHT ||= pad.axes[0] > .5;
        buttons.UP ||= pad.axes[1] < -.5; buttons.DOWN ||= pad.axes[1] > .5;
      }
      const pressed = Object.fromEntries(keys.map(key => [key, active && buttons[key] && !previous[key]]));
      previous = buttons;
      if (!menu || !active) return frame;
      return {...frame, buttons: Object.fromEntries(keys.map(key => [key, !!frame.buttons?.[key] || buttons[key]])),
        pressed: Object.fromEntries(keys.map(key => [key, !!frame.pressed?.[key] || pressed[key]]))};
    }
    function filterGamepad(pad) {
      const held = pad && blocked.get(identity(pad));
      if (!held?.size) return pad;
      return {id: pad.id, index: pad.index, mapping: pad.mapping, connected: pad.connected,
        timestamp: pad.timestamp, axes: pad.axes, vibrationActuator: pad.vibrationActuator,
        buttons: Array.from(pad.buttons, (button, index) => held.has(index)
          ? {pressed: false, touched: false, value: 0} : button)};
    }
    return {sample, filterGamepad};
  }

  // Keep seats stable even when a host controller arrives before or after a local pad.
  function createSystemReader({exclusive = false} = {}) {
    // Action-only ports already consume these devices through the host snapshot.
    // Hide their duplicate native menu poll while managed; raw-input ports retain
    // the complete analog API. Standalone sampling is unchanged.
    if (exclusive) exclusiveSystemReader = true;
    const seats = new Map();
    let session = 0;
    return function sample(reserved, active) {
      if (managedGamepads) { seats.clear(); return []; }
      const devices = getGamepads(true).filter(p => p && p.connected && p.mapping === 'standard');
      for (const [index, seat] of seats) {
        if (reserved.has(seat.id) || !devices.some(d => d.index === index && d.id === seat.controllerId)) {
          seats.delete(index);
        }
      }
      const taken = new Set([...reserved, ...Array.from(seats.values(), seat => seat.id)]);
      return devices.map(device => {
        let seat = seats.get(device.index);
        const baseline = !seat;
        if (!seat) {
          let id = 1;
          while (taken.has(id)) id++;
          taken.add(id);
          seat = {id, controllerId: device.id, session: 'system-' + (++session), blocked: new Set(), aimBlocked: true};
          seats.set(device.index, seat);
        }
        const buttons = {};
        for (const key of keys) buttons[key] = !!device.buttons[indexes[key]]?.pressed;
        const [x, y] = device.axes;
        buttons.LEFT ||= x < -.5;
        buttons.RIGHT ||= x > .5;
        buttons.UP ||= y < -.5;
        buttons.DOWN ||= y > .5;
        for (const key of keys) {
          if (!buttons[key]) seat.blocked.delete(key);
          else if (!active || baseline) seat.blocked.add(key);
          buttons[key] = active && buttons[key] && !seat.blocked.has(key);
        }
        const shaped = shapeGamepad(device);
        if (Math.hypot(device.axes[2] || 0, device.axes[3] || 0) < .15) seat.aimBlocked = false;
        if (!active) seat.aimBlocked = true;
        const aimEnabled = active && !seat.aimBlocked;
        return {aimX: aimEnabled ? (shaped.axes[2] || 0) : 0, aimY: aimEnabled ? (shaped.axes[3] || 0) : 0,
          id: seat.id, controllerId: seat.controllerId, session: seat.session, index: device.index,
          connected: true, transport: 'gamepad', buttons};
      });
    };
  }

  // Snapshot adapters and the event API share the same host transports and trust checks.
  function subscribeHost({onState, onActivity, onDisconnect, onStatus, localEvents} = {}) {
    let revision = -1, session;
    function accept(state, origin) {
      if (!Array.isArray(state?.players) || !Number.isSafeInteger(state.revision) || state.revision < 0 ||
          state.players.some(p => !Number.isSafeInteger(p?.id) || p.id < 1 || !p.buttons)) return;
      if (session === state.session && state.revision <= revision) return;
      session = state.session;
      revision = state.revision;
      rememberGamepads(state);
      onState?.(state, origin);
      onStatus?.('ready');
    }

    function disconnected() {
      // Stay authoritative after a lost host connection: falling back to the same
      // native device could replay held buttons or assign it to another player.
      managedPads = [];
      onDisconnect?.();
    }

    if (subscribeGameKit) return subscribeGameKit(accept);
    if (localEvents) {
      const stream = new EventSource('/__puretv/events');
      stream.onmessage = ({data}) => {
        let state;
        try { state = JSON.parse(data); } catch { return; }
        accept(state);
      };
      stream.onerror = () => { revision = -1; disconnected(); };
      return () => stream.close();
    }

    const address = new URLSearchParams(location.search).get('puretvSocket');
    if (address) {
      onStatus?.('connecting');
      try {
        const url = new URL(address);
        if (url.protocol !== 'ws:' || url.hostname !== '127.0.0.1') throw Error('Invalid host');
        const socket = new WebSocket(url.href);
        let failed = false;
        socket.onmessage = ({data}) => {
          let message;
          try { message = JSON.parse(data); } catch { return; }
          if (message?.type === 'puretv:controller-state') accept(message.state);
        };
        socket.onerror = () => { failed = true; onStatus?.('error'); };
        socket.onclose = () => { disconnected(); if (!failed) onStatus?.('closed'); };
        return () => {
          socket.onmessage = socket.onerror = socket.onclose = null;
          socket.close();
        };
      } catch { onStatus?.('error'); }
    } else if (window !== window.parent) {
      function fromManager(event) {
        if (event.source !== window.parent || !managerOrigin(event.origin)) return;
        const message = event.data;
        if (message?.type === 'puretv:controller-state') accept(message.state, event.origin);
        else if (message?.type === 'puretv:game-activity' && typeof message.active === 'boolean') {
          managerInputActive = message.active;
          onActivity?.(message.active);
        }
      }
      window.addEventListener('message', fromManager);
      window.parent.postMessage({type: 'puretv:game-ready'}, '*');
      onStatus?.('ready');
      return () => window.removeEventListener('message', fromManager);
    } else onStatus?.('ready');
    return () => {};
  }

  function connect({onInput, onPlayers, onStatus} = {}) {
    const address = new URLSearchParams(location.search).get('puretvSocket');
    const host = new Map(), system = new Map();
    let readSystem = createSystemReader();
    let revision = -1, room, unsubscribe, frame, running = false, foreground;
    let roster, status, windowActive, managerActive;

    function setStatus(value) {
      if (status === value) return;
      status = value;
      if (onStatus) onStatus(value);
    }

    function playerList() {
      const players = [...host.values(), ...system.values()].map(pad => Object.assign({}, pad.info))
        .sort((a, b) => a.id - b.id);
      const signature = JSON.stringify(players);
      if (signature === roster) return;
      roster = signature;
      if (onPlayers) onPlayers(players);
    }

    function makePad(id, controllerId, transport) {
      return {info: {id, controllerId, transport}, held: new Set(), blocked: new Set(), counts: {}};
    }

    function emit(pad, key, pressed, count) {
      if (onInput) onInput(Object.assign({}, pad.info, {key, pressed, count}));
    }

    function release(pad, key) {
      if (pad.held.delete(key)) emit(pad, key, false, 0);
    }

    function cancel(pad) {
      for (const key of pad.held) {
        pad.blocked.add(key);
        release(pad, key);
      }
    }

    // The host counts presses even when both edges arrive between two snapshots.
    function update(pad, buttons, counts, baseline) {
      for (const key of keys) {
        const down = buttons[key] === true;
        const total = counts && Number.isSafeInteger(counts[key]) ? counts[key] : 0;
        const delta = Math.max(0, total - (pad.counts[key] || 0));
        if (baseline || !foreground) {
          if (down) pad.blocked.add(key);
          else pad.blocked.delete(key);
          release(pad, key);
        } else {
          if (!down || delta) pad.blocked.delete(key);
          if (!pad.blocked.has(key)) {
            const presses = delta || (down && !pad.held.has(key) ? 1 : 0);
            if (presses) {
              pad.held.add(key);
              emit(pad, key, true, presses);
            }
            if (!down) release(pad, key);
          }
        }
      }
      pad.counts = counts || {};
    }

    function forget(pads) {
      for (const pad of pads.values()) cancel(pad);
      pads.clear();
    }

    function receive(state) {
      if (managedGamepads) forget(system);
      if (state.session !== room) {
        forget(host);
        revision = -1;
        room = state.session;
      }
      if (state.revision <= revision) return;
      const present = new Set(state.players.filter(p => p.connected).map(p => p.id));
      for (const [id, pad] of host) {
        if (!present.has(id)) { cancel(pad); host.delete(id); }
      }
      for (const [index, pad] of system) {
        if (present.has(pad.info.id)) { cancel(pad); system.delete(index); }
      }
      for (const player of state.players) {
        if (!player.connected) continue;
        const id = player.id;
        let pad = host.get(id);
        const changed = pad && (pad.session !== player.session || pad.info.controllerId !== player.controllerId ||
          pad.cancelSeq !== player.cancelSeq);
        if (!pad || changed) {
          if (pad) cancel(pad);
          pad = makePad(id, player.controllerId, player.transport);
          pad.session = player.session;
          pad.cancelSeq = player.cancelSeq;
          host.set(id, pad);
        }
        const active = state.inputEnabled !== false && player.inputActive !== false;
        update(pad, player.buttons, player.buttonCounters, revision < 0 || changed || !active);
      }
      revision = state.revision;
      setStatus('ready');
      playerList();
    }

    function poll() {
      const players = readSystem(new Set(host.keys()), foreground);
      let rosterChanged = roster === undefined;
      for (const [index, pad] of system) {
        if (!players.some(p => p.index === index && p.session === pad.session)) {
          cancel(pad);
          system.delete(index);
          rosterChanged = true;
        }
      }
      for (const player of players) {
        let pad = system.get(player.index);
        if (!pad) {
          pad = makePad(player.id, player.controllerId, player.transport);
          pad.session = player.session;
          system.set(player.index, pad);
          rosterChanged = true;
        }
        update(pad, player.buttons, null, false);
      }
      if (rosterChanged) playerList();
      if (running) frame = requestAnimationFrame(poll);
    }

    function syncFocus() {
      foreground = windowActive && managerActive && !document.hidden;
      if (!foreground) {
        for (const pad of [...host.values(), ...system.values()]) cancel(pad);
      }
    }
    function blur() { windowActive = false; syncFocus(); }
    function focus() { windowActive = true; syncFocus(); }
    function visibility() {
      if (document.hidden || !document.hasFocus()) blur();
      else focus();
    }

    function start() {
      if (running) return;
      running = true;
      managerActive = true;
      windowActive = !document.hidden;
      syncFocus();
      unsubscribe = subscribeHost({
        onState: receive, onStatus: setStatus,
        onActivity(active) { managerActive = active; syncFocus(); },
        onDisconnect() { forget(host); playerList(); },
      });
      window.addEventListener('blur', blur);
      window.addEventListener('focus', focus);
      document.addEventListener('visibilitychange', visibility);
      // On Android TV the native host already forwards the same USB/Bluetooth device.
      if (navigator.getGamepads && !(address && /Android/i.test(navigator.userAgent))) poll();
      else playerList();
    }

    function stop() {
      if (!running) return;
      running = false;
      unsubscribe();
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', visibility);
      if (frame !== undefined) cancelAnimationFrame(frame);
      forget(host);
      forget(system);
      readSystem = createSystemReader();
      revision = -1;
      playerList();
      setStatus('closed');
    }
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', start);
    start();
    return {close() {
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', start);
      stop();
    }};
  }

  window.PlayLinkGamepad = Object.freeze({keys, connect, getSensitivity, getGamepads, createMenuReader, createSystemReader, subscribeHost, readSave, writeSave, createAutosave});
  window.PureTVGamepad = window.PlayLinkGamepad; // Games built with earlier SDK releases.
})();
