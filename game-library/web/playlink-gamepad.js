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

  function managerOrigin(origin) {
    return ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'].includes(origin) ||
      /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
  }

  // A managed game gets one authoritative sample from the client. Keep its analog
  // axes and extended buttons available to ports with their own driving/aiming maps.
  const nativePads = typeof navigator !== 'undefined' && navigator.getGamepads?.bind(navigator);
  let managedGamepads = false, managedPads = [], rawFocused = true, managerInputActive;
  window.addEventListener?.('blur', () => { rawFocused = false; });
  window.addEventListener?.('focus', () => { rawFocused = true; });

  function rememberGamepads(state) {
    managedGamepads = state.systemGamepads === true;
    managedPads = managedGamepads ? state.players.filter(p => p.connected && p.transport === 'gamepad' &&
      p.gamepad?.mapping === 'standard' && Number.isSafeInteger(p.gamepad.index) &&
      p.gamepad.index >= 0 && p.gamepad.index < 32 && Array.isArray(p.gamepad.buttons) &&
      Array.isArray(p.gamepad.axes)).map(p => ({...p.gamepad, connected: true,
        inputActive: state.inputEnabled !== false && p.inputActive !== false})) : [];
  }

  function getGamepads() {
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
      return Array.from(pads, pad => pad || null);
    }
    try { return nativePads ? Array.from(nativePads()) : []; }
    catch { return []; }
  }

  // Keep seats stable even when a host controller arrives before or after a local pad.
  function createSystemReader() {
    const seats = new Map();
    let session = 0;
    return function sample(reserved, active) {
      if (managedGamepads) { seats.clear(); return []; }
      const devices = getGamepads().filter(p => p && p.connected && p.mapping === 'standard');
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
          seat = {id, controllerId: device.id, session: 'system-' + (++session), blocked: new Set()};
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
        return {id: seat.id, controllerId: seat.controllerId, session: seat.session, index: device.index,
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

  window.PlayLinkGamepad = Object.freeze({keys, connect, getGamepads, createSystemReader, subscribeHost, readSave, writeSave});
  window.PureTVGamepad = window.PlayLinkGamepad; // Games built with earlier SDK releases.
})();
