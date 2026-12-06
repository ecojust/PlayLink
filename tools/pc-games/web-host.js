// Shared configuration for the static pages, both standalone and inside PlayLink Manager.
(() => {
  'use strict';
  document.documentElement.dataset.playlinkGame = location.pathname.split('/').slice(-2)[0];
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '../web-host.css';
  document.head.appendChild(style);

  const embedded = window.parent !== window;
  let parentOrigin, controllerState, controllerStatus, saveStatus, saveTimer, controllerTimer;
  let latestSave;
  let saveError;
  const saveOperations = new Map();
  document.documentElement.lang = 'zh-CN';
  // Embedded games use the Manager's controls. Standalone pages keep their canvas
  // full-size and reveal navigation from the left edge, away from macOS chrome.
  if (!embedded) {
    document.addEventListener('DOMContentLoaded', () => {
      const notice = document.createElement('div');
      notice.id = 'playlink-web-notice';
      notice.setAttribute('role', 'status');
      notice.lang = 'zh-CN';
      notice.textContent = '可使用键盘游玩。';
      document.body.appendChild(notice);
      setTimeout(() => notice.remove(), 3500);

      const controls = document.createElement('nav');
      controls.id = 'playlink-web-controls';
      controls.setAttribute('aria-label', '游戏导航');
      const reveal = document.createElement('button');
      reveal.type = 'button';
      reveal.className = 'playlink-web-reveal';
      reveal.setAttribute('aria-label', '显示返回游戏列表按钮');
      reveal.setAttribute('aria-expanded', 'false');
      reveal.setAttribute('aria-controls', 'playlink-web-return');
      reveal.textContent = '›';
      const back = document.createElement('button');
      back.id = 'playlink-web-return';
      back.type = 'button';
      back.textContent = '← 返回游戏列表';
      back.addEventListener('click', () => playLinkPCConfig.exit());
      controls.append(reveal, back);
      const open = active => {
        controls.toggleAttribute('data-open', active);
        reveal.setAttribute('aria-expanded', String(active));
      };
      reveal.addEventListener('click', () => open(true));
      controls.addEventListener('pointerenter', () => open(true));
      controls.addEventListener('pointerleave', () => {
        if (!controls.contains(document.activeElement)) open(false);
      });
      controls.addEventListener('focusin', () => open(true));
      controls.addEventListener('focusout', () => queueMicrotask(() => {
        if (!controls.contains(document.activeElement)) open(false);
      }));
      controls.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        reveal.focus({preventScroll: true});
        open(false);
      });
      document.addEventListener('pointerdown', event => {
        if (!controls.contains(event.target)) open(false);
      });

      controllerStatus = document.createElement('div');
      controllerStatus.id = 'playlink-web-controllers';
      controllerStatus.setAttribute('role', 'status');
      controllerStatus.hidden = true;
      saveStatus = document.createElement('div');
      saveStatus.id = 'playlink-web-save';
      saveStatus.setAttribute('role', 'status');
      saveStatus.setAttribute('aria-live', 'polite');
      saveStatus.hidden = true;
      document.body.append(controls, controllerStatus, saveStatus);
      renderControllers();
      renderSave(latestSave);
      startControllerStatus();
    }, {once: true});
  }

  function renderControllers() {
    if (!controllerStatus) return;
    const players = (controllerState?.players || []).filter(player => player?.connected);
    const names = players.map(player => player.gamepad?.id || player.controllerId || `P${player.id}`);
    if (controllerState?.systemGamepads !== true) {
      try {
        for (const pad of PlayLinkGamepad.getGamepads()) {
          if (pad?.connected && !players.some(player => player.transport === 'gamepad' &&
              player.gamepad?.index === pad.index && player.gamepad?.id === pad.id)) {
            names.push(pad.id || '手柄');
          }
        }
      } catch { /* A missing Gamepad API must not hide connected host devices. */ }
    }
    const text = names.length ? `已连接手柄 · ${names.join(' · ')}` : '';
    if (controllerStatus.textContent !== text) controllerStatus.textContent = text;
    controllerStatus.hidden = !names.length;
  }

  function startControllerStatus() {
    if (!embedded && !controllerTimer) controllerTimer = setInterval(renderControllers, 250);
  }
  window.addEventListener('pagehide', () => {
    clearInterval(controllerTimer);
    controllerTimer = undefined;
    clearTimeout(saveTimer);
  });
  window.addEventListener('pageshow', startControllerStatus);

  function renderSave(detail) {
    if (!saveStatus || !detail) return;
    clearTimeout(saveTimer);
    const labels = {saving: '正在保存…', saved: '已保存', loading: '正在读取存档…', loaded: '已读取存档'};
    const busy = detail.status === 'saving' || detail.status === 'loading';
    const error = detail.status === 'error';
    const label = error ? (detail.operation === 'load' ? '读取存档失败' : '保存失败') : labels[detail.status];
    saveStatus.textContent = label || '';
    saveStatus.hidden = !label;
    saveStatus.toggleAttribute('data-busy', busy);
    saveStatus.toggleAttribute('data-error', error);
    saveStatus.setAttribute('aria-busy', String(busy));
    if (detail.status === 'saved' || detail.status === 'loaded') {
      saveTimer = setTimeout(() => { saveStatus.hidden = true; }, 1800);
    }
  }
  window.addEventListener('playlink:save-status', event => {
    const detail = event.detail;
    if (!detail || detail.gameId !== document.documentElement.dataset.playlinkGame ||
        !['saving', 'saved', 'loading', 'loaded', 'empty', 'error', 'cancelled', 'skipped'].includes(detail.status) ||
        !['save', 'load'].includes(detail.operation)) return;
    event.preventDefault();
    // Forward only the UI state, never saved game data or storage error contents.
    const status = {gameId: detail.gameId, slot: detail.slot, operation: detail.operation,
      operationId: detail.operationId, status: detail.status, reason: detail.reason};
    if (embedded) parent.postMessage({type: 'playlink:save-status', ...status}, parentOrigin || '*');
    else {
      const key = status.operationId || `${status.slot}:${status.operation}`;
      if (status.status === 'saving' || status.status === 'loading') {
        if (!saveOperations.size) saveError = undefined;
        saveOperations.set(key, status);
      } else {
        saveOperations.delete(key);
        if (status.status === 'error') saveError = status;
        else if (['skipped', 'cancelled', 'empty'].includes(status.status) && !saveOperations.size) saveError = undefined;
      }
      latestSave = [...saveOperations.values()].at(-1) || saveError || status;
      renderSave(latestSave);
    }
  });
  playLinkPCConfig.info = {
    platform: 'pc', language: 'zh', qr: '', url: '', addresses: [],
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
          panel.setAttribute('aria-label', '游戏操作说明');
          observer.disconnect();
        }
      }
      observer.observe(document.body, {childList: true});
      labelGuide();
    }, {once: true});
  }

  playLinkPCConfig.subscribe = (receive, onActivity, onDisconnect) => PlayLinkGamepad.subscribeHost({
    onState(state, origin) {
      parentOrigin = origin;
      controllerState = state;
      renderControllers();
      playLinkPCConfig.info.wifiController.state = 'available';
      receive(state);
    },
    onActivity,
    onDisconnect() {
      controllerState = undefined;
      renderControllers();
      onDisconnect?.();
    },
  });
  playLinkPCConfig.exit = () => {
    if (embedded) parent.postMessage({ type: 'puretv:game-exit' }, parentOrigin || '*');
    else location.assign(new URL('../../', location.href).href);
  };
})();
