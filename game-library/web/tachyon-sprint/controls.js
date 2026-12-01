// Keep the game's own race setup, countdown, pause and result actions.
(() => {
  'use strict';
  // The publisher checks config.js on returning to the title or the results.
  // Its pinned configuration is already in this document on every platform.
  const configUrl = new URL('config.js', location.href).href;
  const assetFetch = window.fetch;
  window.fetch = function(input, init) {
    if (input instanceof URL && input.href === configUrl) {
      return Promise.resolve(new Response(document.getElementById('release-config').textContent));
    }
    return assetFetch.call(this, input, init);
  };

  const menu = document.getElementById('menu');
  let launched = false;
  function quickRace() {
    if (launched) return;
    const screen = document.body.dataset.screen;
    const labels = screen === 'title' ? ['Race'] : screen === 'race' ? ['Race now', 'Start'] : [];
    if (!labels.length) return;
    const choice = Array.from(menu.querySelectorAll('.item:not(.off) .label'))
      .find(label => labels.some(name => name === label.textContent.trim() || PlayLinkChinese.translate(name) === label.textContent.trim()));
    if (!choice) return;
    if (screen === 'race') launched = true;
    choice.closest('.item').click();
  }
  const observer = new MutationObserver(() => {
    quickRace();
    if (launched) observer.disconnect();
  });
  observer.observe(menu, {childList: true, subtree: true});
  quickRace();

  // The original standard-pad bindings include analog steering and triggers.
  // Nine-key controllers feed the same action keys as the local keyboard.
  const sdk = window.PlayLinkGamepad;
  const actions = {UP: 'throttle', DOWN: 'brake', LEFT: 'left', RIGHT: 'right',
    A: 'handbrake', B: 'brake', X: 'back', Y: 'view'};
  const navigation = {UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight',
    A: 'Enter', B: 'Escape', START: 'Escape'};
  const down = new Map();
  function keyEvent(type, code) {
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    window.dispatchEvent(new KeyboardEvent(type, {key, code, bubbles: true, cancelable: true}));
  }
  function action(source, key, pressed) {
    const input = source + key;
    const old = down.get(input);
    if (!pressed) {
      if (!old) return;
      down.delete(input);
      if (!Array.from(down.values()).includes(old)) keyEvent('keyup', old);
      return;
    }
    if (old || !window.game) return;
    const code = game.screen === 'drive' && key !== 'START'
      ? game.settings.keys[actions[key]]?.[0] : navigation[key];
    if (code) {
      if (!Array.from(down.values()).includes(code)) keyEvent('keydown', code);
      down.set(input, code);
    }
  }
  // The SDK captures the original browser enumerator before this game starts.
  Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: sdk.getGamepads});
  let info;
  let hasPad = false;
  sdk.connect({
    onInput({id, transport, key, pressed}) {
      if (id === 1 && transport !== 'gamepad') action('room', key, pressed);
    },
    onPlayers(players) {
      hasPad = players.some(player => player.id === 1);
      updatePairing();
    }
  });

  const remoteKeys = {ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
    Enter: 'A', b: 'B', Start: 'START', p: 'START', Select: 'Y'};
  const host = window.PureGameHost;
  function room(value) {
    info = typeof value === 'string' ? JSON.parse(value) : value;
    updatePairing();
  }
  function updatePairing() {
    const card = document.getElementById('tv-pairing');
    if (!card) return;
    card.hidden = hasPad || !info?.url || document.body.dataset.screen !== 'pause';
    if (!card.hidden) {
      card.querySelector('span').textContent = info.url;
      const image = card.querySelector('img');
      image.hidden = !info.qr?.startsWith('data:image/png;base64,');
      if (!image.hidden && image.src !== info.qr) image.src = info.qr;
    }
  }
  if (host) {
    const card = document.createElement('aside');
    card.id = 'tv-pairing';
    card.hidden = true;
    card.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:30;background:#15171c;padding:.45em;color:white;font:14px system-ui';
    card.innerHTML = '<img alt="手机手柄" width="96" height="96"><br><span></span>';
    document.body.appendChild(card);
    new MutationObserver(updatePairing).observe(document.body, {attributes: true, attributeFilter: ['data-screen']});
    room(host.getInfo());
    function suspend() {
      for (const code of new Set(down.values())) keyEvent('keyup', code);
      down.clear();
      if (window.game?.screen === 'drive') {
        keyEvent('keydown', 'Escape');
        keyEvent('keyup', 'Escape');
      }
    }
    window.PureGame = {
      roomInfo: room, networkChanged: room,
      key(key, pressed) { if (remoteKeys[key]) action('remote', remoteKeys[key], pressed); },
      suspend(paused) { if (paused) suspend(); },
      focus(active) { if (!active) suspend(); }
    };
    // The author's mobile gate also catches Android TVs with a supported GPU.
    if (window.raceCard === 'phone') {
      document.addEventListener('DOMContentLoaded', async () => {
        if (await window.raceAdapter()) {
          window.raceAnyway();
        } else {
          document.getElementById('card-line').textContent =
            '这台电视需要支持 WebGPU 的系统 WebView 才能运行。';
        }
      }, {once: true});
    }
  }
})();
