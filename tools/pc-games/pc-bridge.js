// Keep the native synchronous API while receiving independent controller sessions from the PC.
(() => {
  'use strict';
  const { info, alias, gameKit } = playLinkPCConfig;
  if (info.gameIcon) document.addEventListener('DOMContentLoaded', () => {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = info.gameIcon;
    document.head.appendChild(link);
  }, { once: true });
  // These ports consume only the native snapshot. Other ports map raw sticks and buttons themselves.
  const snapshotGames = ['neon-rush', 'used-car-racing', 'night-racer', 'kart-rush', 'qq-speed',
    'alien-shooter', 'cf-transport-ship', 'clawd-pop', 'operation-ironhold', 'kindle', 'super-mario',
    'jackal', 'tank', 'emberbrood', 'lumenrift', 'tetris', 'jewel', 'bumble-basket', 'last-track', 'solder-and-rain'];
  const readSystem = snapshotGames.includes(playLinkPCConfig.gameId) ? PlayLinkGamepad.createSystemReader({exclusive: true}) : null;
  const keys = PlayLinkGamepad.keys;
  const neutral = () => Object.fromEntries(keys.map(key => [key, false]));
  const seats = new Map();
  let revision = -1;
  let foreground = !document.hidden;
  let published = null;
  let stream;

  function cancel(seat) {
    seat.epoch++;
    seat.pending = neutral();
    for (const key of keys) seat.blocked[key] = !!seat.player?.buttons[key];
  }

  function receive(state) {
    for (const next of state.players) {
      const seat = seats.get(next.id) || {
        pending: neutral(), blocked: neutral(), counts: {}, epoch: 0
      };
      const prior = seat.player;
      const changed = prior?.session !== next.session || prior?.connected !== next.connected ||
        prior?.cancelSeq !== next.cancelSeq;
      const baseline = revision < 0 || (changed && !!prior);
      if (changed) {
        cancel(seat);
        seat.blocked = neutral();
      }
      for (const key of keys) {
        const down = !!next.buttons[key];
        const count = next.buttonCounters?.[key] || 0;
        if (!down) seat.blocked[key] = false;
        if (down && (baseline || !foreground)) seat.blocked[key] = true;
        if (!baseline && foreground && !seat.blocked[key] && count > (seat.counts[key] || 0)) {
          seat.pending[key] = true;
        }
      }
      seat.player = next;
      seat.counts = { ...next.buttonCounters };
      seats.set(next.id, seat);
    }
    const present = new Set(state.players.map(player => player.id));
    for (const [id, seat] of seats) {
      if (!present.has(id) && seat.player.connected) {
        cancel(seat);
        seat.player = { ...seat.player, connected: false, buttons: neutral() };
      }
    }
    revision = state.revision;
    info.wifiController.connected = state.players.some(player => player.connected);
  }

  function mappedPlayer(player, buttons, cancelSeq) {
    const pad = player.gamepad && PlayLinkGamepad.getGamepads()[player.gamepad.index];
    const aim = axis => foreground && player.inputActive !== false && player.connected
      ? Math.max(-1, Math.min(1, Number(pad ? pad.axes[axis] : player[axis === 2 ? 'aimX' : 'aimY']) || 0)) : 0;
    return {...player, buttons, inputActive: foreground, cancelSeq,
      x: Number(buttons.RIGHT) - Number(buttons.LEFT),
      y: Number(buttons.DOWN) - Number(buttons.UP), aimX: aim(2), aimY: aim(3),
      a: buttons.A || ((!!alias || gameKit) && buttons.X),
      b: buttons.B || (gameKit && buttons.Y), start: buttons.START, select: !gameKit && buttons.Y};
  }

  function snapshot() {
    const players = [];
    for (const seat of seats.values()) {
      const buttons = neutral();
      for (const key of keys) {
        buttons[key] = foreground && !seat.blocked[key] &&
          (!!seat.player.buttons[key] || seat.pending[key]);
      }
      seat.pending = neutral();
      // Snapshot-only ports recognize the existing nine-key "wifi" family.
      // Raw-input ports keep "gamepad" and read normalized sticks/triggers via
      // PlayLinkGamepad.getGamepads(), preserving their original analog controls.
      const player = readSystem && seat.player.transport === 'gamepad'
        ? {...seat.player, transport: 'wifi'} : seat.player;
      players.push(mappedPlayer(player, buttons, seat.epoch));
    }
    if (readSystem) {
      const taken = new Set(players.filter(p => p.connected).map(p => p.id));
      for (const p of readSystem(taken, foreground)) {
        // The legacy input contract recognizes nine-button controllers as the "wifi" family.
        const local = mappedPlayer({...p, transport: 'wifi'}, p.buttons, 0);
        const vacant = players.findIndex(player => player.id === p.id);
        if (vacant < 0) players.push(local);
        else players[vacant] = local;
      }
      players.sort((a, b) => a.id - b.id);
    }
    return JSON.stringify({
      revision, inputEnabled: foreground, connections: players.filter(player => player.connected).length,
      players,
    });
  }

  const host = Object.freeze({
    snapshot,
    getInfo: () => JSON.stringify(info),
    publish(text) {
      if (typeof text !== 'string' || text.length > 65536) return;
      try { published = JSON.parse(text); } catch { return; }
      playLinkPCConfig.onPublish?.(published);
    },
    exit() { if (playLinkPCConfig.exit) playLinkPCConfig.exit(); else window.close(); },
  });
  window.PureGameHost = host;
  if (alias) window[alias] = host;
  window.PureTVPC = window.PlayLinkPC = Object.freeze({
    published: () => published && JSON.parse(JSON.stringify(published))
  });

  function openStream() {
    if (stream) return;
    const disconnected = () => receive({
      revision,
      players: [...seats.values()].map(({ player }) => ({ ...player, connected: false, buttons: neutral() })),
    });
    stream = playLinkPCConfig.subscribe
      ? playLinkPCConfig.subscribe(receive, undefined, disconnected)
      : PlayLinkGamepad.subscribeHost({ onState: receive, onDisconnect: disconnected, localEvents: true });
  }

  function focus(active) {
    if (active === foreground) return;
    foreground = active;
    info.wifiController.inputActive = foreground;
    if (!active) {
      seats.forEach(cancel);
      readSystem?.(new Set([...seats].filter(([, seat]) => seat.player.connected).map(([id]) => id)), false);
    }
    window.PureGame?.focus?.(active);
  }

  info.wifiController.connected = false;
  info.wifiController.inputActive = foreground;
  openStream();
  addEventListener('pagehide', () => {
    stream?.();
    stream = null;
    focus(false);
  });
  addEventListener('pageshow', () => {
    openStream();
    focus(!document.hidden && document.hasFocus());
  });
  addEventListener('blur', () => focus(false));
  addEventListener('focus', () => focus(!document.hidden));
  document.addEventListener('visibilitychange', () => focus(!document.hidden && document.hasFocus()));
})();
