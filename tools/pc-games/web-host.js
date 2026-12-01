// Shared configuration for the static pages, both standalone and inside PlayLink Manager.
(() => {
  'use strict';
  document.documentElement.dataset.playlinkGame = location.pathname.split('/').slice(-2)[0];
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '../web-host.css';
  document.head.appendChild(style);

  const embedded = window.parent !== window;
  const language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  // The Manager already displays host status outside its game frame.
  if (!embedded) {
    document.addEventListener('DOMContentLoaded', () => {
      const notice = document.createElement('div');
      notice.id = 'playlink-web-notice';
      notice.setAttribute('role', 'status');
      notice.lang = language;
      notice.textContent = language === 'en' ? 'Play with your keyboard.' : '可使用键盘游玩。';
      document.body.appendChild(notice);
      setTimeout(() => notice.remove(), 3500);
    }, {once: true});
  }
  playLinkPCConfig.info = {
    platform: 'pc', language, qr: '', url: '', addresses: [],
    wifiController: { state: 'unavailable', inputEnabled: true }
  };

  // These games reuse the pairing cards for the score and lives once a player joins.
  const game = document.documentElement.dataset.playlinkGame;
  playLinkPCConfig.gameId = game;
  if (['tank', 'super-mario', 'jackal', 'tetris', 'jewel'].includes(game)) {
    document.documentElement.setAttribute('data-player-scorecards', '');
    playLinkPCConfig.onPublish = state => {
      const players = Array.isArray(state?.players) ? state.players : [];
      for (const id of [1, 2]) {
        const joined = players.some(player => player?.id === id && player.joined);
        document.getElementById('player-' + id)?.toggleAttribute('data-game-player', joined);
      }
    };
  } else if (['last-track', 'night-racer', 'ponpoko-kart', 'turbo-kart-rally', 'turbo-kart-rush'].includes(game)) {
    document.documentElement.setAttribute('data-controller-guide', '');
    document.addEventListener('DOMContentLoaded', () => {
      // The guide is attached to the body during each game's asynchronous startup.
      const observer = new MutationObserver(labelGuide);
      function labelGuide() {
        const panel = document.querySelector('#playlink-controller-panel, #puretv-controller-panel');
        if (panel) {
          panel.setAttribute('aria-label', language === 'en' ? 'Game controls' : '游戏操作说明');
          observer.disconnect();
        }
      }
      observer.observe(document.body, {childList: true});
      labelGuide();
    }, {once: true});
  }

  let parentOrigin;
  playLinkPCConfig.subscribe = (receive, onActivity, onDisconnect) => PlayLinkGamepad.subscribeHost({
    onState(state, origin) {
      parentOrigin = origin;
      playLinkPCConfig.info.wifiController.state = 'available';
      receive(state);
    },
    onActivity, onDisconnect,
  });
  playLinkPCConfig.exit = () => {
    if (embedded) parent.postMessage({ type: 'puretv:game-exit' }, parentOrigin || '*');
    else location.assign(new URL('../../', location.href).href);
  };
})();
