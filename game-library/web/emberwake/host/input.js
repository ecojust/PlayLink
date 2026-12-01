export const BUTTONS = Object.freeze(['UP', 'DOWN', 'LEFT', 'RIGHT', 'START', 'A', 'B', 'X', 'Y']);
const empty = () => Object.fromEntries(BUTTONS.map(key => [key, false]));
const copy = value => JSON.parse(JSON.stringify(value));
const nativeKeys = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'A', Start: 'START', p: 'START', b: 'B', A: 'A', B: 'B', X: 'X', Y: 'Y', Select: 'Y' };

function controllerPlayer(player) {
  if (player.transport === 'wifi') return player;
  // Game Kit's phone room predates the transport field. Its x/y axes are
  // distinct from the two face buttons, including when several are held.
  if (player.transport !== 'phone' && (player.transport || typeof player.x !== 'number' || typeof player.y !== 'number')) return player;
  const buttons = { UP: player.y < -.35, DOWN: player.y > .35, LEFT: player.x < -.35, RIGHT: player.x > .35,
    START: player.start === true, A: player.a === true, B: player.b === true,
    X: player.buttonX === true, Y: player.buttonY === true || player.select === true };
  return { ...player, transport: 'phone', buttons };
}

/** Pure frame reducer. Consumes an already-read snapshot; never touches native I/O. */
export function createInputReducer() {
  let previous = empty(), source = '', epoch = null, hasSeenController = false;
  let blocked = empty(), resetPending = false;
  return {
    cancel() { resetPending = true; },
    read(snapshot = {}, local = {}) {
      if (!snapshot || typeof snapshot !== 'object') snapshot = {};
      const players = Array.isArray(snapshot.players) ? snapshot.players.filter(p => p && Number(p.id) > 0).map(controllerPlayer) : [];
      const online = players.filter(p => p.connected === true).sort((a, b) => Number(a.id) - Number(b.id));
      const player = online.find(p => p.transport === 'wifi') || online.find(p => p.transport === 'phone');
      const nextSource = !player ? '' : player.transport === 'phone' ? JSON.stringify(['phone', player.id])
        : JSON.stringify([player.id, player.controllerId, player.session]);
      const nextEpoch = player?.cancelSeq ?? null;
      const changed = source !== nextSource || (!!source && epoch !== nextEpoch);
      const cancelled = resetPending || (changed && !!source);
      const quarantine = cancelled || (changed && hasSeenController && !!nextSource);
      const raw = empty();
      const active = snapshot.inputActive !== false && player?.inputActive !== false;
      for (const key of BUTTONS) raw[key] = !!local[key] || (active && player?.buttons?.[key] === true);
      if (quarantine) for (const key of BUTTONS) blocked[key] = raw[key];
      const buttons = empty(), pressed = empty(), released = empty();
      for (const key of BUTTONS) {
        if (!raw[key]) blocked[key] = false;
        buttons[key] = !quarantine && raw[key] && !blocked[key];
        pressed[key] = buttons[key] && !previous[key];
        // A cancellation is not an intentional release (e.g. rewarded drift).
        released[key] = !cancelled && !quarantine && !buttons[key] && previous[key];
      }
      previous = buttons; source = nextSource; epoch = nextEpoch; resetPending = false;
      if (player) hasSeenController = true;
      return { buttons, pressed, released, connected: !!player, transport: player?.transport || null, cancelled, players: copy(players), source };
    }
  };
}

// The room code is only visible while pairing on the TV's title screen.
function pairingCard() {
  const card = document.createElement('aside');
  card.id = 'playlink-controller-panel';
  card.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:30;pointer-events:none;' +
    'padding:6px;background:#141b20;color:white;font:13px/1.4 system-ui';
  const qr = document.createElement('img');
  qr.alt = '手机手柄房间二维码';
  qr.style.cssText = 'display:block;width:min(108px,18vh);margin:auto;image-rendering:pixelated';
  const label = document.createElement('div');
  card.append(qr, label);
  document.body.appendChild(card);
  return { card, qr, label };
}

export function createController() {
  const reducer = createInputReducer(), held = new Set();
  let taps = empty(), info = {}, infoAt = -Infinity, playing = false, pairing;

  function cancel() {
    held.clear();
    taps = empty();
    reducer.cancel();
  }
  function acceptInfo(value) {
    if (value && typeof value === 'object') info = value;
  }
  window.PureGame = {
    key(key, down) {
      const action = nativeKeys[key];
      if (!action) return;
      if (down) {
        if (!held.has(action)) taps[action] = true;
        held.add(action);
      } else held.delete(action);
    },
    focus(focused) { if (!focused) cancel(); },
    suspend(paused) { if (paused) cancel(); },
    resume() {},
    roomInfo: acceptInfo,
    networkChanged(value) { acceptInfo(value); cancel(); }
  };
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });

  function updatePairing(connected) {
    const visible = !playing && !connected && /^https?:\/\//.test(info.url || '');
    if (!visible) {
      if (pairing) pairing.card.hidden = true;
      return;
    }
    pairing ||= pairingCard();
    const { card, qr, label } = pairing;
    const image = typeof info.qr === 'string' && info.qr.startsWith('data:image/png;base64,') ? info.qr : '';
    qr.hidden = !image;
    qr.style.display = image ? 'block' : 'none';
    if (image && qr.getAttribute('src') !== image) qr.src = image;
    const text = image ? '同一 Wi-Fi 下用手机扫码' : '手机打开 ' + info.url;
    if (label.textContent !== text) label.textContent = text;
    card.hidden = false;
  }
  return {
    poll() {
      const now = performance.now();
      let snapshot;
      try {
        if (window.PureGameHost.getInfo && now - infoAt >= 1000) {
          infoAt = now;
          acceptInfo(JSON.parse(window.PureGameHost.getInfo()));
        }
        snapshot = JSON.parse(window.PureGameHost.snapshot());
      } catch { snapshot = {}; }
      for (const action of held) taps[action] = true;
      const frame = reducer.read(snapshot, taps);
      taps = empty();
      updatePairing(frame.connected);
      return frame;
    },
    setPlaying(value) { playing = value; }
  };
}
