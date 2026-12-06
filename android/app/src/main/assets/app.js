import {openSensitivity, sensitivityURL, sensitivityShortcut} from './gamepad-settings.js';
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const covers = 'https://ecojust.github.io/PlayLink/games/';
  const gameOrigin = 'https://games.playlink.local';
  const tv = new URLSearchParams(location.search).get('tv') === '1';
  const retired = new Set();
  const installed = new Set();
  let catalog, selectedCategory = '', current, sequence = 0, paused = false, catalogTimer;
  let nativeControllers = [];
  let stickPointer = null;
  let returnGameId;
  if (tv) {
    document.body.classList.add('tv-mode');
    document.querySelector('.platform').textContent = 'Android TV 游戏库';
    document.querySelector('.intro .eyebrow').textContent = '大屏游戏，即刻开场';
    document.querySelector('.intro h1').textContent = '客厅里的游戏时光';
    document.querySelector('.intro > p:last-child').textContent = '方向键选择，确定键打开。游戏内使用蓝牙或 USB 手柄，返回键回到游戏库。';
    document.querySelector('footer').textContent = '游戏表现取决于电视性能与 Android System WebView 版本。游戏内请连接手柄；长按 BACK + START 返回游戏库。';
    $('toggle-controls').hidden = true;
  }


  sensitivityShortcut(() => !current, undefined, {playing:() => !!current, exit:closeGame});
  $('stick-settings-open').addEventListener('click', () => openSensitivity());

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
    retired.clear();
    for (const id of value.retiredIds || []) if (typeof id === 'string') retired.add(id);
    catalog = {...value, games: value.games.filter(game => !retired.has(game.id) &&
      game.files.some(file => file.path === `web/${game.id}/tv.html` && file.bytes > 0))};
    if (!catalog.groups.some(group => group.id === selectedCategory)) selectedCategory = '';
    $('catalog-error').hidden = true;
    renderCategories();
    renderGames();
  }

  function nativeRequest(request) {
    try { return window.prompt(JSON.stringify(request), 'playlink-native') === 'ok'; }
    catch { return false; }
  }

  function catalogError(message) {
    clearTimeout(catalogTimer);
    $('refresh-catalog').disabled = false;
    $('catalog-error').hidden = false;
    $('catalog-error-detail').textContent = message || '请检查网络后重试；已下载的游戏仍可离线游玩。';
    if (!catalog) $('count').textContent = '游戏库未加载';
  }

  function loadCatalog(refresh = false) {
    clearTimeout(catalogTimer);
    $('catalog-error').hidden = true;
    $('refresh-catalog').disabled = true;
    if (!catalog) $('count').textContent = '正在加载游戏库…';
    // The native host owns the catalog and downloads, including offline inventory.
    catalogTimer = setTimeout(() => catalogError('游戏库暂未响应，请重试。'), 20000);
    if (!nativeRequest({op: refresh ? 'refresh' : 'bootstrap'})) {
      catalogError('无法连接下载服务，请关闭后重新打开应用。');
    }
  }

  function formatBytes(bytes) {
    const value = Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
    if (value < 1024) return `${Math.round(value)} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  function gameBytes(game) {
    return [...(catalog.shared || []), ...game.files].reduce((sum, file) =>
      sum + (Number.isFinite(file.bytes) ? Math.max(0, file.bytes) : 0), 0);
  }

  function browserControllers() {
    try { return Array.from(navigator.getGamepads?.() || []).filter(pad => pad?.connected); }
    catch { return []; }
  }

  function updateControllerStatus() {
    const pads = browserControllers();
    const devices = pads.length ? pads.map(pad => String(pad.id || '外接手柄'))
      : nativeControllers.map(device => String(device.name || '外接手柄'));
    const external = devices.length
      ? `已连接 ${devices.length} 个外接手柄：${devices.join('、')}。具体操作以游戏支持为准。`
      : tv ? '未连接外接手柄。可用遥控器浏览游戏库，游玩时请连接蓝牙或 USB 手柄。' : '未连接外接手柄，可使用屏幕手柄。';
    $('library-controller-status').textContent = tv ? external : `屏幕手柄可用 · ${external}`;
    $('player-controller-status').textContent = current
      ? tv ? external : `${current.touch ? (playable() ? '屏幕手柄已就绪' : '屏幕手柄等待游戏就绪') : '屏幕手柄已隐藏'} · ${external}`
      : external;
  }

  function renderCategories() {
    const focused = document.activeElement?.dataset.category;
    $('categories').replaceChildren();
    for (const group of [{id: '', zh: '全部游戏'}, ...catalog.groups]) {
      const button = document.createElement('button');
      button.textContent = group.zh;
      button.dataset.category = group.id;
      button.setAttribute('aria-pressed', String(selectedCategory === group.id));
      button.addEventListener('click', () => {
        selectedCategory = group.id;
        renderCategories();
        renderGames();
      });
      $('categories').append(button);
      if (tv && focused === group.id) focusTV(button);
    }
  }

  function renderGames() {
    if (!catalog) return;
    const focused = document.activeElement?.dataset.game;
    const term = $('search').value.trim().toLocaleLowerCase();
    const games = catalog.games.filter(game => (!selectedCategory || game.category === selectedCategory) &&
      [game.zh, game.en, game.author || ''].some(text => text.toLocaleLowerCase().includes(term)))
      .sort((a, b) => Number(installed.has(b.id)) - Number(installed.has(a.id)));
    $('count').textContent = `${games.length} 款游戏`;
    $('no-results').hidden = games.length > 0;
    const cards = games.map(game => {
      const button = document.createElement('button');
      button.className = 'game-card';
      button.dataset.game = game.id;
      button.setAttribute('aria-label', `游玩 ${game.zh}`);
      const cover = document.createElement('div');
      cover.className = 'cover';
      const fallback = document.createElement('span');
      fallback.textContent = game.zh.slice(0, 1);
      fallback.setAttribute('aria-hidden', 'true');
      const image = document.createElement('img');
      image.src = installed.has(game.id)
        ? `${gameOrigin}/${game.id}/web/${game.id}/thumb.png` : covers + game.id + '/thumb.png';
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
      const status = document.createElement('span');
      status.className = installed.has(game.id) ? 'download-status installed' : 'download-status';
      status.textContent = installed.has(game.id) ? '已下载 · 离线游玩' : `下载并游玩 · ${formatBytes(gameBytes(game))}`;
      copy.append(title, author, status);
      button.append(cover, copy);
      button.addEventListener('click', () => openGame(game));
      return button;
    });
    $('games').replaceChildren(...cards);
    if (tv && !current && !document.querySelector('dialog[open]')) {
      const target = focused && cards.find(card => card.dataset.game === focused);
      if (target) focusTV(target);
      else if (document.activeElement === document.body) focusTV($('stick-settings-open'));
    }
  }

  function sendState() {
    if (!current?.ready || !current.frame) return;
    current.frame.contentWindow.postMessage({type: 'puretv:controller-state', state: current.controls.snapshot()}, gameOrigin);
  }

  function sendActivity(active) {
    if (!current?.ready || !current.frame) return;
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

  function playable() {
    return current?.ready && current.loaded && !current.failed;
  }

  function updateControls() {
    const enabled = Boolean(playable() && !paused && !document.hidden);
    current.controls.setActive(enabled);
    $('touch-controls').hidden = !current.touch;
    $('touch-controls').classList.toggle('pending', !enabled);
    $('touch-controls').setAttribute('aria-disabled', String(!enabled));
    $('stick').setAttribute('aria-disabled', String(!enabled));
    document.querySelectorAll('[data-key]').forEach(button => { button.disabled = !enabled; });
    updateControllerStatus();
  }

  function setTouch(visible) {
    if (!current) return;
    visible = visible && !tv;
    current.touch = visible;
    current.controls.setConnected(visible);
    resetVisuals();
    updateControls();
    $('toggle-controls').textContent = visible ? '隐藏手柄' : '显示手柄';
    $('toggle-controls').setAttribute('aria-pressed', String(visible));
    $('control-hint').hidden = !visible || !playable();
    sendState();
    focusGame();
  }

  function focusGame() {
    if (playable() && !paused && !document.hidden) {
      current.frame.focus({preventScroll: true});
      current.frame.contentWindow.focus();
    }
  }

  function loadingStatus() {
    if (!current || current.failed || current.revealed) return;
    const progress = $('load-progress');
    progress.removeAttribute('value');
    $('download-progress').hidden = true;
    if (current.preparing) {
      const download = current.download;
      const phase = download?.phase || 'checking';
      $('loading-title').textContent = phase === 'downloading' ? '正在下载游戏…'
        : phase === 'verifying' ? '正在校验游戏文件…' : '正在检查本地游戏…';
      $('loading-detail').textContent = phase === 'downloading' ? '完整下载后可离线游玩，返回游戏库将取消本次下载。'
        : phase === 'verifying' ? '下载完成，正在确认文件完整性。' : (tv ? '已下载的游戏将从电视直接启动。' : '已下载的游戏将从手机直接启动。');
      if (download && Number.isFinite(download.totalBytes) && download.totalBytes > 0 && phase !== 'checking') {
        const bytes = Math.min(download.totalBytes, Math.max(0, Number(download.downloadedBytes) || 0));
        progress.max = download.totalBytes;
        progress.value = bytes;
        const percent = Math.floor(bytes / download.totalBytes * 100);
        const files = Number.isInteger(download.totalFiles) && download.totalFiles > 0
          ? ` · ${Math.min(download.totalFiles, Math.max(0, Number(download.completedFiles) || 0))}/${download.totalFiles} 个文件` : '';
        $('download-progress').textContent = `${percent}% · ${formatBytes(bytes)} / ${formatBytes(download.totalBytes)}${files}`;
        $('download-progress').hidden = false;
      }
    } else {
      $('loading-title').textContent = current.loaded ? '正在准备游戏…' : '正在打开已下载游戏…';
      $('loading-detail').textContent = current.loaded ? '本地页面已载入，正在等待游戏响应。' : (tv ? '正在从电视读取游戏文件。' : '正在从手机读取游戏文件。');
      if (current.stageElapsed >= 15000) $('loading-detail').textContent += ' 当前启动较慢，可继续等待或重试。';
    }
    $('loading-elapsed').textContent = `已等待 ${Math.floor(current.elapsed / 1000)} 秒`;
    progress.setAttribute('aria-label', $('loading-title').textContent);
  }

  function failGame(title, detail) {
    if (!current || current.failed || current.revealed) return;
    current.failed = true;
    if (tv) document.title = 'PlayLink · error';
    clearInterval(current.loadingTimer);
    $('loading').hidden = true;
    $('game-error').hidden = false;
    $('game-error-title').textContent = title;
    $('game-error-detail').textContent = detail;
    $('control-hint').hidden = true;
    cancelInput();
    updateControls();
    sendState();
    if (tv) focusTV($('retry-game'));
  }

  function loadError(error) {
    if (!current?.frame || error?.url !== current.url) return;
    const code = Number.isInteger(error.code) ? error.code : 0;
    if (error.kind === 'http') {
      failGame('本地游戏文件无法打开', `资源返回 HTTP ${code}。请重试以重新检查游戏文件。`);
    } else if (error.kind === 'tls') {
      failGame('无法建立安全连接', '请检查手机日期和时间，或更换网络后重试。');
    } else if (error.kind === 'network') {
      const reason = code === -2 ? '无法解析游戏服务器地址。'
        : code === -8 ? '连接游戏服务器超时。'
          : '无法连接游戏服务器。';
      failGame('游戏加载失败', `${reason}请检查网络，尝试切换 Wi-Fi／移动网络后重试。（错误 ${code}）`);
    }
  }

  function tickLoading() {
    if (!current || current.failed || current.revealed) return;
    const now = performance.now();
    const delta = Math.max(0, now - current.lastTick);
    current.lastTick = now;
    if (paused || document.hidden) return;
    current.elapsed += delta;
    current.stageElapsed += delta;
    loadingStatus();
    if (!current.preparing && current.stageElapsed >= (current.loaded ? 45000 : 120000)) {
      failGame(current.loaded ? '游戏未响应' : '游戏加载超时', current.loaded
        ? '页面已载入，但游戏未能启动。请重试；若仍失败，请更新 Android System WebView 或尝试其他游戏。'
        : '本地游戏资源长时间未能载入。请重试以重新检查文件，或尝试其他游戏。');
    }
  }

  function revealGame() {
    if (!playable() || current.revealed) return;
    current.revealed = true;
    if (tv) document.title = 'PlayLink · game';
    clearInterval(current.loadingTimer);
    $('loading').hidden = true;
    $('game-error').hidden = true;
    updateControls();
    $('control-hint').hidden = !current.touch;
    focusGame();
    sendState();
    clearTimeout(current.hintTimeout);
    current.hintTimeout = setTimeout(() => { $('control-hint').hidden = true; }, 6500);
  }

  function preparedGame(url) {
    const expected = `${gameOrigin}/${current.game.id}/web/${current.game.id}/tv.html`;
    if (url !== expected) {
      failGame('游戏文件无法打开', '游戏入口不正确，请重试以重新检查文件。');
      return;
    }
    current.preparing = false;
    current.stageElapsed = 0;
    current.lastTick = performance.now();
    installed.add(current.game.id);
    renderGames();
    const frame = document.createElement('iframe');
    frame.title = current.game.zh;
    frame.allow = "autoplay; gamepad; fullscreen 'none'";
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock');
    current.frame = frame;
    current.url = sensitivityURL(`${url}?lang=zh&playlinkAttempt=${current.requestId}`);
    const active = current;
    frame.addEventListener('load', () => {
      if (current !== active || current.failed || current.loaded) return;
      tickLoading();
      current.loaded = true;
      current.stageElapsed = 0;
      loadingStatus();
      revealGame();
    });
    frame.src = current.url;
    $('frame-container').append(frame);
    loadingStatus();
  }

  function nativeEvent(event) {
    if (event?.type === 'search-cancel') {
      if (tv && !current) focusTV($('search'));
      return;
    }
    if (event?.type === 'search') {
      if (!tv || current || typeof event.query !== 'string') return;
      $('search').value = event.query;
      renderGames();
      focusTV($('games').querySelector('.game-card') || $('search'));
      return;
    }
    if (event?.type === 'catalog') {
      try {
        if (!validCatalog(event.catalog)) throw new Error('Invalid catalog');
        installed.clear();
        for (const id of event.installed || []) if (typeof id === 'string') installed.add(id);
        installCatalog(event.catalog);
        clearTimeout(catalogTimer);
        $('refresh-catalog').disabled = false;
      } catch { catalogError('游戏目录无法读取，请重试。'); }
      return;
    }
    if (event?.type === 'catalog-error') { catalogError(event.message); return; }
    if (event?.type === 'controllers') {
      nativeControllers = Array.isArray(event.devices) ? event.devices.filter(device => device && typeof device.name === 'string') : [];
      updateControllerStatus();
      return;
    }
    if (!current || current.failed || !current.preparing || event?.id !== current.game.id || event.requestId !== current.requestId) return;
    if (event.type === 'download' && ['checking', 'downloading', 'verifying'].includes(event.phase)) {
      current.download = event;
      loadingStatus();
    } else if (event.type === 'prepared') {
      preparedGame(event.url);
    } else if (event.type === 'download-error') {
      failGame('游戏下载未完成', `${event.message || '无法完成游戏下载。'} 请检查网络和手机存储空间后重试。`);
    }
  }

  function openGame(game) {
    const touch = !tv && (current?.touch ?? true);
    closeGame();
    returnGameId = game.id;
    const requestId = `${Date.now()}-${++sequence}`;
    const controls = MobileControls.create(`phone-${requestId}`);
    current = {game, frame: null, controls, requestId, ready: false, loaded: false, touch,
      preparing: true, failed: false, revealed: false, elapsed: 0, stageElapsed: 0, lastTick: performance.now()};
    controls.setConnected(touch);
    controls.setActive(false);
    $('library').hidden = true;
    $('player').hidden = false;
    $('loading').hidden = false;
    $('game-error').hidden = true;
    updateControls();
    $('control-hint').hidden = true;
    $('game-title').textContent = game.zh;
    $('toggle-controls').textContent = touch ? '隐藏手柄' : '显示手柄';
    $('toggle-controls').setAttribute('aria-pressed', String(touch));
    document.body.classList.add('playing');
    document.title = tv ? 'PlayLink · loading' : 'PlayLink · game';
    if (tv) focusTV($('cancel-loading'));
    loadingStatus();
    current.loadingTimer = setInterval(tickLoading, 1000);
    if (browserControllers().length) setTouch(false);
    if (!nativeRequest({op: 'prepare', id: game.id, requestId})) {
      failGame('无法启动下载', '下载服务暂不可用，请关闭后重新打开应用。');
    }
  }

  function closeGame() {
    if (!current) return false;
    current.controls.setActive(false);
    sendState();
    sendActivity(false);
    clearInterval(current.loadingTimer);
    clearTimeout(current.hintTimeout);
    if (current.preparing) nativeRequest({op: 'cancel', requestId: current.requestId});
    current.frame?.remove();
    current = null;
    resetVisuals();
    $('player').hidden = true;
    $('library').hidden = false;
    document.body.classList.remove('playing');
    document.title = 'PlayLink';
    updateControllerStatus();
    if (tv) focusTV(Array.from($('games').children).find(card => card.dataset.game === returnGameId) || $('stick-settings-open'));
    return true;
  }

  function setPaused(value) {
    paused = value;
    if (!current) return;
    current.lastTick = performance.now();
    updateControls();
    resetVisuals();
    sendState();
    sendActivity(!paused && !document.hidden);
    if (!paused) focusGame();
  }

  window.PlayLinkMobile = Object.freeze({pause: () => setPaused(true), resume: () => setPaused(false), back, remoteKey, loadError, nativeEvent});
  window.addEventListener('message', event => {
    if (!current?.frame || event.source !== current.frame.contentWindow || event.origin !== gameOrigin) return;
    if (event.data?.type === 'puretv:game-exit') closeGame();
    else if (event.data?.type === 'puretv:game-ready' && !current.failed) {
      current.ready = true;
      current.controls.cancel();
      resetVisuals();
      loadingStatus();
      sendState(); // Always publish a neutral baseline before the first press.
      revealGame();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (current) {
      current.lastTick = performance.now();
      updateControls();
      resetVisuals();
      sendState();
      sendActivity(!paused && !document.hidden);
      if (!document.hidden) focusGame();
    }
  });
  window.addEventListener('pagehide', () => setPaused(true));
  window.addEventListener('gamepadconnected', () => {
    if (current) setTouch(false);
    updateControllerStatus();
  });
  window.addEventListener('gamepaddisconnected', () => {
    try {
      if (current && !Array.from(navigator.getGamepads?.() || []).some(pad => pad?.connected)) setTouch(true);
    } catch { /* Manual overlay toggle stays available. */ }
    updateControllerStatus();
  });

  for (const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); // Keep focus inside the game; its SDK cancels input on blur.
      if (!playable() || !current.touch || paused || document.hidden || (event.pointerType === 'mouse' && event.button !== 0)) return;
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
    if (!playable() || !current.touch || paused || document.hidden || stickPointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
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

  // TV navigation stays in the host only while a host screen owns interaction.
  // Once a game is ready its iframe receives ordinary keyboard/gamepad input.
  function focusTV(element) {
    if (!element) return;
    element.focus({preventScroll: true});
    element.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function back() {
    const dialog = document.querySelector('#stick-settings[open]');
    if (dialog) { dialog.close(); if (tv) focusTV($('stick-settings-open')); return true; }
    return closeGame();
  }

  function tvTargets() {
    const dialog = document.querySelector('#stick-settings[open]');
    const root = dialog || (current ? $(current.failed ? 'game-error' : 'loading') : $('library'));
    return Array.from(root.querySelectorAll('button:not(:disabled), input:not(:disabled)'))
      .filter(element => !element.closest('[hidden]') && element.getClientRects().length);
  }

  function remoteKey(event = {}) {
    const {key, repeat = false} = event;
    if (!tv || paused || document.hidden) return false;
    if (key === 'Escape' || key === 'BrowserBack') return back();
    if (current?.revealed && !current.failed) return false;
    const targets = tvTargets();
    if (!targets.length) return false;
    let focused = document.activeElement;
    if (!targets.includes(focused)) { focused = targets[0]; focusTV(focused); }
    if (key === 'Enter' || key === ' ') {
      if (!repeat) {
        if (focused === $('search')) nativeRequest({op: 'keyboard'});
        else focused.click();
      }
      return true;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return false;
    const dialog = document.querySelector('#stick-settings[open]');
    if (dialog) {
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        focusTV(targets[(targets.indexOf(focused) + (key === 'ArrowDown' ? 1 : -1) + targets.length) % targets.length]);
      } else if (focused.matches('input[type=range]')) {
        key === 'ArrowRight' ? focused.stepUp() : focused.stepDown();
        focused.dispatchEvent(new Event('input', {bubbles: true}));
      }
      return true;
    }
    // Preserve text caret editing; up/down still leaves the search field.
    if (focused === $('search') && event instanceof KeyboardEvent && (key === 'ArrowLeft' || key === 'ArrowRight')) return false;
    const vertical = key === 'ArrowUp' || key === 'ArrowDown';
    const sign = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
    const source = focused.getBoundingClientRect();
    const axis = vertical ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'];
    const [start, end, crossStart, crossEnd] = axis;
    const center = (source[start] + source[end]) / 2;
    const crossCenter = (source[crossStart] + source[crossEnd]) / 2;
    const ranked = targets.filter(target => target !== focused).map(target => {
      const rect = target.getBoundingClientRect();
      const distance = ((rect[start] + rect[end]) / 2 - center) * sign;
      const offset = Math.abs((rect[crossStart] + rect[crossEnd]) / 2 - crossCenter);
      const aligned = rect[crossEnd] > source[crossStart] + 1 && rect[crossStart] < source[crossEnd] - 1;
      return {target, distance, score: distance + offset * 2 + (aligned ? 0 : 1000)};
    }).filter(item => item.distance > 1).sort((a, b) => a.score - b.score);
    if (ranked.length) focusTV(ranked[0].target);
    return true;
  }

  if (tv) {
    document.addEventListener('keydown', event => {
      if (remoteKey(event)) event.preventDefault();
    });
    let lastPads = '', previous = {}, repeatAt = Infinity;
    const readNav = () => {
      const pads = browserControllers().filter(pad => pad.mapping === 'standard');
      const down = (pad, index) => pad.buttons[index]?.pressed || pad.buttons[index]?.value > .5;
      const state = {};
      for (const pad of pads) {
        state.ArrowUp ||= down(pad, 12) || pad.axes[1] < -.6;
        state.ArrowDown ||= down(pad, 13) || pad.axes[1] > .6;
        state.ArrowLeft ||= down(pad, 14) || pad.axes[0] < -.6;
        state.ArrowRight ||= down(pad, 15) || pad.axes[0] > .6;
        state.Enter ||= down(pad, 0); state.Escape ||= down(pad, 1);
      }
      return {state, identity: pads.map(pad => `${pad.index}:${pad.id}`).join('|')};
    };
    function pollTV(time) {
      const {state, identity} = readNav();
      const blocked = paused || document.hidden || !document.hasFocus() || document.querySelector('dialog[open]') || current?.revealed;
      if (blocked || identity !== lastPads) { previous = state; lastPads = identity; repeatAt = Infinity; }
      else {
        for (const key of ['Escape', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
          const arrow = key.startsWith('Arrow');
          if (state[key] && (!previous[key] || arrow && time >= repeatAt)) {
            remoteKey({key, repeat: Boolean(previous[key])});
            repeatAt = time + (previous[key] ? 140 : 380);
            break;
          }
        }
        previous = state;
      }
      requestAnimationFrame(pollTV);
    }
    requestAnimationFrame(pollTV);
  }

  $('search').addEventListener('input', renderGames);
  $('retry-catalog').addEventListener('click', () => loadCatalog(Boolean(catalog)));
  $('refresh-catalog').addEventListener('click', () => loadCatalog(true));
  for (const id of ['exit-game', 'return-library', 'cancel-loading']) $(id).addEventListener('click', closeGame);
  for (const id of ['reload-game', 'retry-game', 'retry-loading']) $(id).addEventListener('click', () => { if (current) openGame(current.game); });
  $('toggle-controls').addEventListener('click', () => { if (current) setTouch(!current.touch); });
  updateControllerStatus();
  loadCatalog();
})();
