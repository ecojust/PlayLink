// Horizon's embedded player can stay active while the Manager toolbar has DOM focus.
// web-host.js authenticates controller snapshots and provides the bridge handshake.
(() => {
  'use strict';
  const { info } = pureTVPCConfig;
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
    seat.pending.clear();
    seat.blocked = new Set(keys.filter(key => seat.player?.buttons[key]));
  }

  function updateActivity() {
    const next = onPage && !document.hidden && (managerActive ?? focused);
    if (active === next) return;
    active = next;
    info.wifiController.inputActive = active;
    if (!active) seats.forEach(cancel);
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
        seat = { epoch: 0, pending: new Set(), blocked: new Set() };
        seats.set(next.id, seat);
      }
      const changed = prior && (prior.session !== next.session || prior.connected !== next.connected ||
        prior.cancelSeq !== next.cancelSeq || prior.controllerId !== next.controllerId);
      if (changed) cancel(seat);
      for (const key of keys) {
        const down = !!next.buttons[key];
        if (!down) seat.blocked.delete(key);
        if (down && (!active || changed || revision < 0)) seat.blocked.add(key);
        if (active && !changed && revision >= 0 && !seat.blocked.has(key) &&
            (next.buttonCounters?.[key] || 0) > (prior?.buttonCounters?.[key] || 0)) seat.pending.add(key);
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
        const buttons = Object.fromEntries(keys.map(key => [key, active && !seat.blocked.has(key) &&
          (!!seat.player.buttons[key] || seat.pending.has(key))]));
        seat.pending.clear();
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
      pureTVPCConfig.onPublish?.(published);
    },
    exit: () => pureTVPCConfig.exit()
  });
  window.PureTVPC = Object.freeze({
    get active() { return active; },
    published: () => published && JSON.parse(JSON.stringify(published))
  });

  info.wifiController.inputActive = active;
  info.wifiController.connected = false;
  unsubscribe = pureTVPCConfig.subscribe(receive);
  addEventListener('blur', () => { focused = false; updateActivity(); });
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
    unsubscribe ??= pureTVPCConfig.subscribe(receive);
  });
})();
