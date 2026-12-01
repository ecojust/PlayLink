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
// Game-side input for pureTV web games. Load as a classic script before the game.
(() => {
  'use strict';
  const indexes = {UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, START: 9, A: 0, B: 1, X: 2, Y: 3};
  const keys = Object.freeze(Object.keys(indexes));

  function managerOrigin(origin) {
    return ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'].includes(origin) ||
      /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
  }

  function connect({onInput, onPlayers, onStatus} = {}) {
    const address = new URLSearchParams(location.search).get('puretvSocket');
    const embedded = window !== window.parent;
    const host = new Map(), system = new Map();
    let revision = -1, room, socket, frame, running = false, foreground;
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

    function receive(message) {
      const state = message && message.state;
      if (!state || message.type !== 'puretv:controller-state' || !Array.isArray(state.players) ||
          !Number.isSafeInteger(state.revision) || state.revision < 0) return;
      if (state.players.some(p => !p || !Number.isSafeInteger(p.id) || p.id < 1 || !p.buttons)) return;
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

    function receiveParent(event) {
      if (event.source !== window.parent || !managerOrigin(event.origin)) return;
      const message = event.data;
      if (message && message.type === 'puretv:game-activity' && typeof message.active === 'boolean') {
        managerActive = message.active;
        syncFocus();
      } else receive(message);
    }

    function poll() {
      let devices;
      try { devices = Array.from(navigator.getGamepads()).filter(p => p && p.connected && p.mapping === 'standard'); }
      catch (error) { devices = []; }
      let rosterChanged = roster === undefined;
      for (const [index, pad] of system) {
        if (!devices.some(p => p.index === index && p.id === pad.info.controllerId)) {
          cancel(pad);
          system.delete(index);
          rosterChanged = true;
        }
      }
      const taken = new Set([...host.values(), ...system.values()].map(pad => pad.info.id));
      for (const device of devices) {
        let pad = system.get(device.index);
        const baseline = !pad;
        if (!pad) {
          let id = 1;
          while (taken.has(id)) id++;
          taken.add(id);
          pad = makePad(id, device.id, 'gamepad');
          system.set(device.index, pad);
          rosterChanged = true;
        }
        const buttons = {};
        for (const key of keys) buttons[key] = !!(device.buttons[indexes[key]] && device.buttons[indexes[key]].pressed);
        const [x, y] = device.axes;
        buttons.LEFT = buttons.LEFT || x < -.5;
        buttons.RIGHT = buttons.RIGHT || x > .5;
        buttons.UP = buttons.UP || y < -.5;
        buttons.DOWN = buttons.DOWN || y > .5;
        update(pad, buttons, null, baseline);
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
      if (address) {
        setStatus('connecting');
        try {
          const url = new URL(address);
          if (url.protocol !== 'ws:' || url.hostname !== '127.0.0.1') throw Error('Invalid host');
          socket = new WebSocket(url.href);
          socket.onmessage = ({data}) => {
            let message;
            try { message = JSON.parse(data); } catch (error) { return; }
            receive(message);
          };
          socket.onerror = () => setStatus('error');
          socket.onclose = () => { forget(host); playerList(); if (status !== 'error') setStatus('closed'); };
        } catch (error) { setStatus('error'); }
      } else if (embedded) {
        window.addEventListener('message', receiveParent);
        window.parent.postMessage({type: 'puretv:game-ready'}, '*');
        setStatus('ready');
      } else setStatus('ready');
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
      window.removeEventListener('message', receiveParent);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', visibility);
      if (frame !== undefined) cancelAnimationFrame(frame);
      if (socket) {
        socket.onmessage = socket.onerror = socket.onclose = null;
        socket.close();
        socket = undefined;
      }
      forget(host);
      forget(system);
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

  window.PureTVGamepad = Object.freeze({keys, connect});
})();
