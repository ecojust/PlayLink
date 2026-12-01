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
  const menuText = new Map(Object.entries({
    'TACHYON SPRINT': '快子冲刺', RACE: '比赛', 'TIME TRIAL': '计时赛',
    OPTIONS: '设置', CONTROLS: '操作说明', PAUSED: '已暂停', RESULT: '比赛结果',
    QUALIFIED: '排位结果', LEADERBOARD: '排行榜', SHARE: '分享', 'SOUND TEST': '声音测试',
    Race: '比赛', 'Race now': '立即比赛', Start: '开始', 'Race again': '再赛一次',
    'Qualify, then race': '先参加排位赛', 'Skip qualifying: race now': '跳过排位，立即比赛',
    'Qualify again': '重跑排位赛', 'To the grid': '前往发车区', 'Time trial': '计时赛',
    Options: '设置', Leaderboard: '排行榜', Share: '分享', 'Copy link': '复制链接',
    Copied: '已复制', 'Post on X': '发布到 X', 'More ways…': '更多分享方式…',
    'Join the boards': '加入排行榜', 'Driver name': '车手名称', Country: '国家或地区',
    Pause: '暂停', Resume: '继续', Restart: '重新开始', 'Leave for the menu': '返回主菜单',
    'Put all back as they were': '恢复原设置', 'Sound test': '声音测试', Stop: '停止',
    'Keys and buttons': '按键设置', 'To drive': '驾驶操作', 'Full screen': '全屏',
    Difficulty: '难度', 'Match my pace': '匹配我的速度', 'A fixed level': '固定难度',
    Laps: '圈数', Damage: '车损', 'Marks only': '仅外观损伤',
    'Anti-lock brakes': '防抱死制动', 'Traction control': '牵引力控制',
    'Stability control': '车身稳定控制', Gears: '挡位', Automatic: '自动', 'By hand': '手动',
    'Racing line': '建议走线', Corners: '仅弯道', Camera: '视角', Detail: '画质',
    'Restart with this detail': '按当前画质重新启动', 'Not needed': '无需重启',
    'Show frame rate': '显示帧率', 'Speed in': '速度单位', 'Readout for developers': '开发调试信息',
    'Master volume': '主音量', Car: '车辆音效', 'Effects and menus': '音效与菜单',
    'Menu music': '菜单音乐', 'Engine sound': '引擎声',
    On: '开启', Off: '关闭', High: '高', Medium: '中', Low: '低', Auto: '自动', Full: '完整',
    Choose: '移动选项', Change: '调整', Select: '确定', Page: '翻页', Back: '返回',
    'Change…': '更改…', Refresh: '刷新', Driver: '车手', Lap: '圈数', Gap: '差距',
    Qualifying: '排位赛', 'Race time': '比赛用时', 'Fastest lap': '最快圈', Best: '最佳',
    'One hill circuit. Seven rivals. Or the clock.': '在山地赛道挑战七名对手，或单独挑战计时。',
    'The hill circuit · eight cars · a standing start': '山地赛道 · 八辆赛车 · 静止发车',
    'The hill circuit · alone · against your best': '山地赛道 · 单人驾驶 · 挑战个人纪录',
    'Straight to the grid, fifth of eight. Your rivals find your pace during the first lap.':
      '直接从第五位发车，共八辆赛车。对手会在第一圈适应你的速度。',
    'Flying laps alone against the ghost of your own best lap. The clock starts when you cross the line.':
      '单独驾驶，与个人最快圈的幽灵车竞速。越过起跑线后开始计时。',
    'Keeps the wheels turning under hard braking, so the car still steers.':
      '急刹时防止车轮锁死，使车辆仍能转向。',
    'Brakes a wheel to catch a slide before it becomes a spin.':
      '车辆侧滑时对单个车轮制动，防止车辆打转。',
  }));

  function translateMenu() {
    const walker = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest('td, [contenteditable]')) continue;
      const label = node.data.trim();
      const translated = menuText.get(label);
      if (translated) node.data = node.data.replace(label, translated);
    }
    for (const element of menu.querySelectorAll('[aria-label], [title]')) {
      for (const attribute of ['aria-label', 'title']) {
        const translated = menuText.get(element.getAttribute(attribute));
        if (translated) element.setAttribute(attribute, translated);
      }
    }
  }

  let launched = false;
  function quickRace() {
    if (launched) return;
    const screen = document.body.dataset.screen;
    const labels = screen === 'title' ? ['Race'] : screen === 'race' ? ['Race now', 'Start'] : [];
    if (!labels.length) return;
    const choices = new Set(labels.flatMap(label => [label, menuText.get(label)]));
    const choice = Array.from(menu.querySelectorAll('.item:not(.off) .label'))
      .find(label => choices.has(label.textContent.trim()));
    if (!choice) return;
    if (screen === 'race') launched = true;
    choice.closest('.item').click();
  }
  const observer = new MutationObserver(() => {
    quickRace();
    translateMenu();
  });
  observer.observe(menu, {childList: true, characterData: true, subtree: true});
  quickRace();
  translateMenu();

  // The original standard-pad bindings include analog steering and triggers.
  // Nine-key controllers feed the same action keys as the local keyboard.
  const sdk = window.PureTVGamepad;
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
    card.innerHTML = '<img alt="手机手柄 / Phone controller" width="96" height="96"><br><span></span>';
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
