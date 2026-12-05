(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const pages = 'https://ecojust.github.io/PlayLink/games/';
  const gameOrigin = new URL(pages).origin;
  const remoteCatalog = 'https://raw.githubusercontent.com/ecojust/PlayLink/master/game-library/web/catalog.json';
  const retired = new Set();
  let catalog, selectedCategory = '', current, sequence = 0, paused = false, catalogRequest = 0;
  let stickPointer = null;

  function validCatalog(value) {
    const named = item => item && typeof item.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) &&
      typeof item.zh === 'string' && typeof item.en === 'string';
    return value?.version === 1 && Array.isArray(value.groups) && value.groups.every(named) &&
      Array.isArray(value.games) && value.games.length <= 500 && value.games.every(game => named(game) &&
        value.groups.some(group => group.id === game.category) && Array.isArray(game.files) &&
        (!game.author || typeof game.author === 'string'));
  }

  function installCatalog(value) {
    if (!validCatalog(value)) throw new Error('Invalid catalog');
    catalog = {...value, games: value.games.filter(game => !retired.has(game.id) &&
      game.files.some(file => file.path === `web/${game.id}/tv.html` && file.bytes > 0))};
    if (!catalog.groups.some(group => group.id === selectedCategory)) selectedCategory = '';
    $('catalog-error').hidden = true;
    renderCategories();
    renderGames();
  }

  async function readJson(url, timeout = 12000) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeout);
    try {
      const response = await fetch(url, {signal: abort.signal, cache: 'no-cache'});
      if (!response.ok) throw new Error('Catalog unavailable');
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  async function loadCatalog() {
    const request = ++catalogRequest;
    $('catalog-error').hidden = true;
    $('count').textContent = '正在加载游戏库…';
    try {
      const bundled = await readJson('catalog.json');
      if (request !== catalogRequest) return;
      for (const id of bundled.retiredIds || []) if (typeof id === 'string') retired.add(id);
      installCatalog(bundled);
    } catch {
      if (request !== catalogRequest) return;
      $('catalog-error').hidden = false;
      $('count').textContent = '游戏库未加载';
    }
    try {
      const latest = await readJson(remoteCatalog);
      if (request === catalogRequest) installCatalog(latest);
    } catch { /* The packaged catalog remains usable when the update service is offline. */ }
  }

  function renderCategories() {
    $('categories').replaceChildren();
    for (const group of [{id: '', zh: '全部游戏'}, ...catalog.groups]) {
      const button = document.createElement('button');
      button.textContent = group.zh;
      button.setAttribute('aria-pressed', String(selectedCategory === group.id));
      button.addEventListener('click', () => {
        selectedCategory = group.id;
        renderCategories();
        renderGames();
      });
      $('categories').append(button);
    }
  }

  function renderGames() {
    if (!catalog) return;
    const term = $('search').value.trim().toLocaleLowerCase();
    const games = catalog.games.filter(game => (!selectedCategory || game.category === selectedCategory) &&
      [game.zh, game.en, game.author || ''].some(text => text.toLocaleLowerCase().includes(term)));
    $('count').textContent = `${games.length} 款游戏`;
    $('no-results').hidden = games.length > 0;
    const cards = games.map(game => {
      const button = document.createElement('button');
      button.className = 'game-card';
      button.setAttribute('aria-label', `游玩 ${game.zh}`);
      const cover = document.createElement('div');
      cover.className = 'cover';
      const fallback = document.createElement('span');
      fallback.textContent = game.zh.slice(0, 1);
      fallback.setAttribute('aria-hidden', 'true');
      const image = document.createElement('img');
      image.src = pages + game.id + '/thumb.png';
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => image.remove(), {once: true});
      cover.append(fallback, image);
      const copy = document.createElement('span');
      copy.className = 'card-copy';
      const title = document.createElement('strong');
      title.textContent = game.zh;
      const author = document.createElement('small');
      author.textContent = game.author || game.en;
      copy.append(title, author);
      button.append(cover, copy);
      button.addEventListener('click', () => openGame(game));
      return button;
    });
    $('games').replaceChildren(...cards);
  }

  function sendState() {
    if (!current?.ready) return;
    current.frame.contentWindow.postMessage({type: 'puretv:controller-state', state: current.controls.snapshot()}, gameOrigin);
  }

  function sendActivity(active) {
    if (!current?.ready) return;
    current.frame.contentWindow.postMessage({type: 'puretv:game-activity', active}, gameOrigin);
  }

  function resetVisuals() {
    stickPointer = null;
    $('stick-thumb').style.transform = '';
    document.querySelectorAll('[data-key]').forEach(button => button.classList.remove('held'));
  }

  function cancelInput() {
    current?.controls.cancel();
    resetVisuals();
    sendState();
  }

  function setTouch(visible) {
    if (!current) return;
    current.touch = visible;
    current.controls.setConnected(visible);
    resetVisuals();
    $('touch-controls').hidden = !visible;
    $('toggle-controls').textContent = visible ? '隐藏手柄' : '显示手柄';
    $('toggle-controls').setAttribute('aria-pressed', String(visible));
    $('control-hint').hidden = !visible || !current.ready;
    sendState();
    focusGame();
  }

  function focusGame() {
    if (current && !paused && !document.hidden) {
      current.frame.focus({preventScroll: true});
      current.frame.contentWindow.focus();
    }
  }

  function revealGame() {
    if (!current?.ready || !current.loaded) return;
    clearTimeout(current.timeout);
    $('loading').hidden = true;
    $('game-error').hidden = true;
    $('touch-controls').hidden = !current.touch;
    $('control-hint').hidden = !current.touch;
    focusGame();
    sendState();
    clearTimeout(current.hintTimeout);
    current.hintTimeout = setTimeout(() => { $('control-hint').hidden = true; }, 6500);
  }

  function openGame(game) {
    closeGame();
    const frame = document.createElement('iframe');
    frame.title = game.zh;
    // The Activity already fills the display; iframe fullscreen would hide the touch controls.
    frame.allow = "autoplay; gamepad; fullscreen 'none'";
    // Remote games can run scripts and retain saves, but cannot navigate the app or open popups.
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock');
    const controls = MobileControls.create(`phone-${Date.now()}-${++sequence}`);
    current = {game, frame, controls, ready: false, loaded: false, touch: true};
    const active = current;
    controls.setActive(!paused && !document.hidden);
    $('library').hidden = true;
    $('player').hidden = false;
    $('loading').hidden = false;
    $('game-error').hidden = true;
    $('touch-controls').hidden = true;
    $('control-hint').hidden = true;
    $('game-title').textContent = game.zh;
    $('toggle-controls').textContent = '隐藏手柄';
    $('toggle-controls').setAttribute('aria-pressed', 'true');
    document.body.classList.add('playing');
    document.title = 'PlayLink · game';
    frame.addEventListener('load', () => {
      if (current !== active) return;
      current.loaded = true;
      revealGame();
    });
    frame.src = pages + game.id + '/tv.html?lang=zh';
    $('frame-container').append(frame);
    current.timeout = setTimeout(() => {
      if (current !== active) return;
      $('loading').hidden = true;
      $('game-error').hidden = false;
      cancelInput();
    }, 30000);
    try {
      if (Array.from(navigator.getGamepads?.() || []).some(pad => pad?.connected)) setTouch(false);
    } catch { /* A connected controller can also hide the overlay with the toolbar. */ }
  }

  function closeGame() {
    if (!current) return false;
    current.controls.setActive(false);
    sendState();
    sendActivity(false);
    clearTimeout(current.timeout);
    clearTimeout(current.hintTimeout);
    current.frame.remove();
    current = null;
    resetVisuals();
    $('player').hidden = true;
    $('library').hidden = false;
    document.body.classList.remove('playing');
    document.title = 'PlayLink';
    return true;
  }

  function setPaused(value) {
    paused = value;
    if (!current) return;
    current.controls.setActive(!paused && !document.hidden);
    resetVisuals();
    sendState();
    sendActivity(!paused && !document.hidden);
    if (!paused) focusGame();
  }

  window.PlayLinkMobile = Object.freeze({pause: () => setPaused(true), resume: () => setPaused(false), back: closeGame});
  window.addEventListener('message', event => {
    if (!current || event.source !== current.frame.contentWindow || event.origin !== gameOrigin) return;
    if (event.data?.type === 'puretv:game-exit') closeGame();
    else if (event.data?.type === 'puretv:game-ready') {
      current.ready = true;
      current.controls.cancel();
      sendState(); // Always publish a neutral baseline before the first press.
      revealGame();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (current) {
      current.controls.setActive(!paused && !document.hidden);
      resetVisuals();
      sendState();
      sendActivity(!paused && !document.hidden);
      if (!document.hidden) focusGame();
    }
  });
  window.addEventListener('pagehide', () => setPaused(true));
  window.addEventListener('gamepadconnected', () => { if (current) setTouch(false); });
  window.addEventListener('gamepaddisconnected', () => {
    try {
      if (current && !Array.from(navigator.getGamepads?.() || []).some(pad => pad?.connected)) setTouch(true);
    } catch { /* Manual overlay toggle stays available. */ }
  });

  for (const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); // Keep focus inside the game; its SDK cancels input on blur.
      if (!current?.ready || !current.touch || paused || (event.pointerType === 'mouse' && event.button !== 0)) return;
      button.setPointerCapture(event.pointerId);
      focusGame();
      current.controls.set(`button-${event.pointerId}`, [button.dataset.key]);
      button.classList.add('held');
      sendState();
    });
    const release = event => {
      if (!current) return;
      current.controls.remove(`button-${event.pointerId}`);
      if (!current.controls.snapshot().players[0].buttons[button.dataset.key]) button.classList.remove('held');
      sendState();
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', event => event.preventDefault());
  }

  const stick = $('stick');
  function moveStick(event) {
    if (!current || event.pointerId !== stickPointer) return;
    const rect = stick.getBoundingClientRect();
    let x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    let y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    const length = Math.max(1, Math.hypot(x, y));
    x /= length; y /= length;
    $('stick-thumb').style.transform = `translate(${x * rect.width * .28}px,${y * rect.height * .28}px)`;
    current.controls.set('stick', MobileControls.directions(x, y));
    sendState();
  }
  stick.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (!current?.ready || !current.touch || paused || stickPointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    focusGame();
    moveStick(event);
  });
  stick.addEventListener('pointermove', moveStick);
  function releaseStick(event) {
    if (!current || event.pointerId !== stickPointer) return;
    stickPointer = null;
    $('stick-thumb').style.transform = '';
    current.controls.remove('stick');
    sendState();
  }
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);
  stick.addEventListener('lostpointercapture', releaseStick);
  stick.addEventListener('contextmenu', event => event.preventDefault());

  $('search').addEventListener('input', renderGames);
  $('retry-catalog').addEventListener('click', loadCatalog);
  for (const id of ['exit-game', 'return-library']) $(id).addEventListener('click', closeGame);
  for (const id of ['reload-game', 'retry-game']) $(id).addEventListener('click', () => { if (current) openGame(current.game); });
  $('toggle-controls').addEventListener('click', () => { if (current) setTouch(!current.touch); });
  loadCatalog();
})();
