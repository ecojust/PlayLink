// Horizon's embedded player can stay active while the Manager toolbar has DOM focus.
// web-host.js authenticates controller snapshots and provides the bridge handshake.
(() => {
  'use strict';
  const { info } = playLinkPCConfig;
  const keys = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'START', 'A', 'B', 'X', 'Y'];
  const seats = new Map();
  let managerActive;
  let focused = !document.hidden;
  let onPage = true;
  let active = focused;
  let revision = -1;
  let unsubscribe;
  let published;

  function cancel(seat) {
    seat.epoch++;
    seat.baseline = true;
    seat.pending = {};
    seat.blocked = new Set(keys.filter(key => seat.player?.buttons[key]));
  }

  function updateActivity() {
    const next = onPage && !document.hidden && (managerActive ?? focused);
    if (active === next) return;
    active = next;
    info.wifiController.inputActive = active;
    if (!active) seats.forEach(cancel);
    else seats.forEach(seat => { seat.baseline = true; });
    window.PureGame?.focus?.(active);
  }

  addEventListener('message', event => {
    if (parent === window || event.source !== parent || event.data?.type !== 'puretv:game-activity' ||
        typeof event.data.active !== 'boolean') return;
    if (!['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'].includes(event.origin) &&
        !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(event.origin)) return;
    managerActive = event.data.active;
    updateActivity();
  });

  function receive(state) {
    const present = new Set();
    for (const next of state.players) {
      present.add(next.id);
      let seat = seats.get(next.id);
      const prior = seat?.player;
      if (!seat) {
        seat = { epoch: 0, pending: {}, last: {}, baseline: true, blocked: new Set() };
        seats.set(next.id, seat);
      }
      const changed = prior && (prior.session !== next.session || prior.connected !== next.connected ||
        prior.cancelSeq !== next.cancelSeq || prior.controllerId !== next.controllerId);
      if (changed) cancel(seat);
      for (const key of keys) {
        const down = !!next.buttons[key];
        const count = next.buttonCounters?.[key];
        const presses = prior ? count - (prior.buttonCounters?.[key] || 0) : Math.min(count, 1);
        if (!down) seat.blocked.delete(key);
        if (!active || changed || revision < 0) {
          if (down) seat.blocked.add(key);
        } else if (Number.isSafeInteger(presses) && presses > 0) {
          // A new down counter also proves release/repress when TCP updates were coalesced.
          seat.blocked.delete(key);
          seat.pending[key] = (seat.pending[key] || 0) + presses;
        }
      }
      seat.player = next;
    }
    for (const [id, seat] of seats) {
      if (present.has(id) || !seat.player.connected) continue;
      cancel(seat);
      seat.player = { ...seat.player, connected: false, buttons: {} };
    }
    revision = state.revision;
    info.wifiController.connected = state.players.some(player => player.connected);
  }

  window.PureGameHost = Object.freeze({
    snapshot() {
      const players = Array.from(seats.values(), seat => {
        // The game's first sample across a focus/session boundary cancels old input.
        // Deliver a neutral sample there, leaving post-boundary taps for the next poll.
        const buttons = {};
        for (const key of keys) {
          const pending = seat.pending[key] || 0;
          buttons[key] = active && !seat.baseline && !seat.blocked.has(key) &&
            !(pending && seat.last[key]) && (!!seat.player.buttons[key] || pending > 0);
          // Adjacent taps need an intervening release sample for the game's edge detector.
          if (buttons[key] && pending) seat.pending[key] = pending - 1;
        }
        seat.baseline = false;
        seat.last = buttons;
        return { ...seat.player, buttons, inputActive: active, cancelSeq: seat.epoch,
          x: Number(buttons.RIGHT) - Number(buttons.LEFT), y: Number(buttons.DOWN) - Number(buttons.UP),
          aimX: 0, aimY: 0, a: buttons.A, b: buttons.B, start: buttons.START, select: buttons.Y };
      });
      return JSON.stringify({ revision, inputEnabled: active, players,
        connections: players.filter(player => player.connected).length });
    },
    getInfo: () => JSON.stringify(info),
    publish(text) {
      if (typeof text !== 'string' || text.length > 65536) return;
      try { published = JSON.parse(text); } catch { return; }
      playLinkPCConfig.onPublish?.(published);
    },
    exit: () => playLinkPCConfig.exit()
  });
  window.PlayLinkPC = Object.freeze({
    get active() { return active; },
    published: () => published && JSON.parse(JSON.stringify(published))
  });

  info.wifiController.inputActive = active;
  info.wifiController.connected = false;
  unsubscribe = playLinkPCConfig.subscribe(receive);
  addEventListener('blur', () => {
    focused = false;
    updateActivity();
    // DOM blur also clears local controls when the native Manager stays foreground.
    if (active) seats.forEach(cancel);
  });
  addEventListener('focus', () => { focused = true; updateActivity(); });
  document.addEventListener('visibilitychange', () => { focused = document.hasFocus(); updateActivity(); });
  addEventListener('pagehide', () => {
    onPage = false;
    updateActivity();
    unsubscribe?.();
    unsubscribe = null;
  });
  addEventListener('pageshow', () => {
    onPage = true;
    focused = document.hasFocus();
    updateActivity();
    unsubscribe ??= playLinkPCConfig.subscribe(receive);
  });
})();
