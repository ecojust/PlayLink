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
  const controlActions = {
    Throttle: '油门', 'Brake / reverse': '刹车／倒车', 'Steer left': '向左转向',
    'Steer right': '向右转向', Handbrake: '手刹', 'Change up': '升挡',
    'Change down': '降挡', 'Back on the road': '重置到赛道',
    'Change view': '切换视角', 'Sound on / off': '开启／关闭声音', 'Full screen': '全屏',
  };
  const menuText = new Map(Object.entries({
    ...controlActions,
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
    'Back to the time trial where you left it.': '从暂停处继续计时赛。',
    'Back to the qualifying lap where you left it.': '从暂停处继续排位圈。',
    'Back to the race where you left it.': '从暂停处继续比赛。',
    'The time trial again from the start; your best lap is kept.': '从头开始计时赛，保留个人最快圈。',
    'The qualifying lap again from the start.': '从头开始排位圈。',
    'The race again from the lights. The places of this one are lost.': '从发车重新开始，本场名次将清除。',
    'The race now. Your rivals are set to what this lap has shown so far, or find your pace in the first lap. Backspace does this while driving.':
      '立即开始比赛。对手的速度会根据当前排位圈表现设定，也可能在比赛第一圈适应你的速度。驾驶时可按退格键跳过排位。',
    'Aids, camera and sound take effect when you resume; difficulty and laps in the next race.':
      '驾驶辅助、视角和声音设置在继续时生效。难度和圈数从下一场比赛起生效。',
    'Ends this time trial and goes back to the title.': '结束本场计时赛并返回主菜单。',
    'Ends this qualifying lap and goes back to the title.': '结束本次排位圈并返回主菜单。',
    'Ends this race and goes back to the title.': '结束本场比赛并返回主菜单。',
    'Put all back as they were': '恢复原设置', 'Sound test': '声音测试', Stop: '停止',
    'Keys and buttons': '按键设置', 'To drive': '驾驶操作',
    Driving: '驾驶', More: '更多',
    'Press a key or a button…': '请按键盘键或手柄按钮…',
    'Press a pad button…': '请按手柄按钮…',
    "Escape always pauses as well. The pad's left stick always steers.":
      'Esc 始终可暂停。手柄左摇杆始终可转向。',
    "Escape always pauses; choose it to set the pad's button.":
      'Esc 始终可暂停。选择此项可设置手柄的暂停键。',
    'Every key and button as the game first had them.': '将所有键盘和手柄按键恢复为默认设置。',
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
    'Best lap': '最快圈', Date: '日期', Mode: '模式', Time: '用时', Leave: '退出',
    World: '全球', 'My records': '我的记录', 'Loading…': '正在加载…',
    'Each driver\'s best lap · race laps with their penalties added': '各车手最快圈 · 比赛圈速含罚时',
    'No laps yet.': '暂无圈速记录。',
    'No laps yet: set a time in a race, the time trial or qualifying.': '暂无圈速记录。可在比赛、计时赛或排位赛中取得成绩。',
    'Offline: the board cannot be reached now. Try again later.': '暂时无法连接排行榜，请稍后再试。',
    'Offline: the boards cannot be reached now; what this browser keeps.': '暂时无法连接排行榜，正在显示本机记录。',
    'Not on the boards: choose Join the boards to give a name and a country.': '尚未加入排行榜。请选择「加入排行榜」，填写车手名称和国家或地区。',
    'The boards do not know this driver yet: they did not take its registration. What this browser keeps:': '排行榜尚未收到该车手的注册信息，正在显示本机记录。',
    'Your best': '个人最快圈', 'Did not finish': '未完赛', 'Still racing': '仍在比赛',
    'Not counted': '未计入', 'Not sent': '未提交', Counted: '已计入',
    '· best lap': '· 最快圈', 'Your lap': '你的圈速', 'not counted': '未计入',
    'on the grid': '发车位', 'on pole': '杆位',
    Easy: '简单', Normal: '普通', Hard: '困难',
    'of eight · your lap': '（共八位） · 你的圈速',
    'The lap could not be read: you start fifth. Your rivals will find your pace during the first lap of the race.':
      '无法读取本圈数据，你将从第五位发车。对手会在比赛第一圈适应你的速度。',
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
    Display: '显示', Sound: '声音', 'Hear each…': '逐项试听…',
    'How many laps a race is. The time trial is flying laps without end.':
      '设置比赛圈数。计时赛可以不限圈数连续驾驶。',
    'Full: a hard blow slows the car for the rest of the race. Marks only: it shows on the car and costs nothing.':
      '完整车损：严重碰撞会让车辆在本场余下时间减速。仅外观损伤：车身会留下痕迹，性能不受影响。',
    'Holds back the throttle when the rear wheels spin. Low lets the car slide a little.':
      '后轮打滑时限制油门。低档允许车辆轻微侧滑。',
    'A line drawn on the road, red where to brake. Corners: only near each corner.':
      '在路面上绘制建议走线，红色表示需要刹车。选择「仅弯道」时只在弯道附近显示。',
    "Choose the key or the pad's button for each action.": '为各项操作设置键盘或手柄按键。',
    'How much the game draws. High is the game as made; Medium and Low keep the frame rate up on a slower machine; Auto picks for this one and steps down when frames run late.':
      '高画质显示完整效果。中、低画质可在性能较弱的设备上提高帧率。自动会根据设备性能选择画质，并在帧率下降时调低设置。',
    'Part of a change takes effect after a restart.': '部分画质改动将在重启后生效。',
    'Not needed now: the game is drawing every part of the detail chosen. After Detail is changed, this loads the game again so every part of the new one applies.':
      '当前画质已完全生效。更改画质后可使用此项重启游戏，让新设置完全生效。',
    'Frames drawn a second, in the corner below the dashboard, on the title and while driving.':
      '在标题页和驾驶时显示每秒帧数，位置在仪表板下方一角。',
    'The speed on the dashboard.': '设置仪表板的速度单位。',
    'Numbers from the simulation in a corner while driving, for whoever works on the game.':
      '驾驶时在画面一角显示模拟数据，供开发调试使用。',
    'Every sound at once.': '调节所有声音的音量。',
    'Your engine, tyres and the road, and the rivals round you.':
      '调节引擎、轮胎、路面及周围对手的声音。',
    'The start lights, a lap, a penalty, and moves in the menus.':
      '调节发车灯、圈速、处罚和菜单操作音效。',
    'The music in the menus. A race has none.': '调节菜单音乐，比赛期间没有背景音乐。',
  }));
  const actionByNote = new Map(Object.entries(controlActions).map(([action, label]) => [action.toLowerCase(), label]));
  const keyLabels = {
    'Space bar': '空格', Left: '左方向键', Right: '右方向键', Up: '上方向键',
    Down: '下方向键', Escape: 'Esc', Backspace: '退格键',
  };
  function bindingValue(text) {
    const [keys, button] = text.split(' · pad ');
    const keyboard = keys.split(' or ').map(key => keyLabels[key] ?? key).join(' 或 ');
    return button == null ? keyboard : `${keyboard} · 手柄 ${button}`;
  }

  const gridPlaces = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  const lapReasons = {
    'went past the track limits': '驶出了赛道',
    'were put back on the road': '被重置到赛道',
  };
  const rivalPaces = {
    'about 3 s a lap slower than your pace': '对手每圈比你慢约 3 秒',
    'at your pace': '对手与你的速度相当',
    'about 2 s a lap quicker than your pace': '对手每圈比你快约 2 秒',
  };
  function rivalLevel(level) {
    return level === 'the gentlest level' ? '最低难度' : `难度 ${level.split(' ')[1]}/10`;
  }
  function qualifyingPace(text) {
    return text.replace(/^: your rivals are set (about 3 s a lap slower than your pace|at your pace|about 2 s a lap quicker than your pace)(.*)\.$/,
      (original, pace, detail) => {
        const level = detail.match(/the gentlest level|level \d+(?:\.\d+)? of 10/)?.[0];
        if (!level) return original;
        if (detail.includes('this lap moved your place')) {
          return `：${rivalPaces[pace]}，维持${rivalLevel(level)}。本圈仅改变你的发车顺序。`;
        }
        if (detail.endsWith('as before this lap')) {
          return `：${rivalPaces[pace]}，维持排位前的${rivalLevel(level)}。`;
        }
        return `：${rivalPaces[pace]}。根据本圈表现，对手设为${rivalLevel(level)}。`;
      });
  }
  function nextRaceAdvice(text) {
    return text
      .replace(/Fixed level (\d+) of 10 is about your pace\./, '固定难度 $1/10 与你的速度相当。')
      .replace(/Your best lap was ([\d:.]+): a rival at level (\d+) of 10 laps about as fast \(this one was level (\d+)\)\. Choose "Fixed level \2" under Difficulty\./,
        '你的最快圈是 $1，与难度 $2/10 的对手速度相当（本场难度为 $3）。可在「难度」中选择「固定难度 $2」。')
      .replace(/Started (\w+), finished (\w+): (\d+) places? (gained|lost)\./,
        (_, start, finish, count, change) => `第 ${gridPlaces.indexOf(start) + 1} 位发车，第 ${gridPlaces.indexOf(finish) + 1} 名完赛，${change === 'gained' ? '上升' : '下降'} ${count} 位。`)
      .replace(/Started and finished (\w+)\./,
        (_, place) => `发车和完赛均为第 ${gridPlaces.indexOf(place) + 1} 位。`)
      .replace(/You won easily: /, '你轻松夺冠。')
      .replace(/You won: /, '你赢得了比赛。')
      .replace(/Off the podium: /, '你未能登上领奖台。')
      .replace(/your rivals are already at (the gentlest level|level \d+(?:\.\d+)? of 10), (the quickest, )?and stay there\./,
        (_, level, quickest) => `对手维持${rivalLevel(level)}${quickest ? '，已达到最快速度' : ''}。`)
      .replace(/your rivals (?:get quicker|ease) for the next race, still at the gentlest level \(about ([\d.]+) s a lap (quicker|slower)\)\./,
        (_, seconds, pace) => `下场仍为最低难度，对手每圈将${pace === 'quicker' ? '加快' : '放慢'}约 ${seconds} 秒。`)
      .replace(/your rivals (?:step up|ease) for the next race, from (level [\d.]+(?: of 10)?|the gentlest level) to (level [\d.]+ of 10|the gentlest level) \(about ([\d.]+) s a lap (quicker|slower)\)\./,
        (_, from, to, seconds, pace) => `下场对手由${rivalLevel(from)}调整为${rivalLevel(to)}，每圈${pace === 'quicker' ? '加快' : '放慢'}约 ${seconds} 秒。`)
      .replace(/On the podium: your rivals stay at (the gentlest level|level \d+(?:\.\d+)? of 10)\.( Win, and they step up\.)?/,
        (_, level, win) => `你登上了领奖台，对手维持${rivalLevel(level)}。${win ? '赢得比赛后难度会提高。' : ''}`)
      .replace(/No qualifying lap, so this race began with your rivals at (level \d+(?:\.\d+)? of 10)(, and you were quicker than that field)?\. From how you drove it, your rivals are set at (the gentlest level|level \d+(?:\.\d+)? of 10) for the next race\. A qualifying lap also gives you a grid place by your time\./,
        (_, initial, faster, next) => `本场跳过排位赛，对手以${rivalLevel(initial)}起步${faster ? '，你的速度超过了他们' : ''}。根据本场表现，下场对手设为${rivalLevel(next)}。参加排位赛可按圈速决定发车顺序。`);
  }
  const menuPatterns = [
    [/^(\d+) laps?$/, '$1 圈'],
    [/^Auto (?:\((High|Medium|Low)\)|· (\d+)%)$/,
      (_, quality, scale) => quality ? `自动（${menuText.get(quality)}）` : `自动 · ${scale}%`],
    [/^Where the race is seen from\. (.+) changes it while driving\.$/,
      '设置比赛视角。驾驶时按 $1 切换。'],
    [/^The game fills the screen\. (.+) does the same at any time\.$/,
      '让游戏占满屏幕。随时按 $1 可切换全屏。'],
    [/^Only part of (High|Medium|Low) is drawn yet\. For all of it, choose the row below: Restart with this detail\.$/,
      (_, quality) => `当前只启用了部分${menuText.get(quality)}画质效果。要启用全部效果，请选择下方的「按当前画质重新启动」。`],
    [/^Loads the game again so every part of (High|Medium|Low) applies\. Until then only part of it is drawn\.$/,
      (_, quality) => `重启游戏以启用全部${menuText.get(quality)}画质效果。重启前只显示部分效果。`],
    [/^Auto is drawing (High|Medium|Low) at (\d+)% of its picture a side because this device ran slow frames; it comes back by itself when there is room\.$/,
      (_, quality, scale) => `设备帧率较低，自动模式正以${menuText.get(quality)}画质和 ${scale}% 的宽高比例渲染。性能回升后会自动调高比例。`],
    [/^By hand: change up and down yourself \((.+) and (.+), or the pad's shoulders\)\.$/,
      (_, up, down) => `手动挡：按 ${bindingValue(up)} 升挡，按 ${bindingValue(down)} 降挡，也可使用手柄肩键。`],
    [/^Press the key or the pad's button for (.+) now\. Escape keeps what it was\.$/,
      (original, action) => actionByNote.has(action) ? `请按下「${actionByNote.get(action)}」的新按键。按 Esc 保留原设置。` : original],
    [/^Choose it, then press the key or the pad's button for (.+)\. The new one takes the place of the keys it had\.$/,
      (original, action) => actionByNote.has(action) ? `选择此项后，按下「${actionByNote.get(action)}」的新按键以替换原设置。` : original],
    [/^(\d+) drivers? in the world$/, '全球共有 $1 名车手'],
    [/^(\d+) drivers? in (.+)$/, '$2共有 $1 名车手'],
    [/^(\d+)(?:st|nd|rd|th) in the world$/, '全球第 $1 名'],
    [/^(\d+)(?:st|nd|rd|th) in (.+)$/, '$2第 $1 名'],
    [/^of (\d+)( · race time)?$/, (_, total, time) => `共 ${total} 名车手${time ? ' · 比赛用时' : ''}`],
    [/^· started (\d+)(?:st|nd|rd|th)$/, '· 第 $1 位发车'],
    [/^\+(\d+(?:\.\d+)?) s penalty$/, '加罚 $1 秒'],
    [/^\+(\d+) lap$/, '落后 $1 圈'],
    [/^The lap did not count(?:: you (went past the track limits|were put back on the road))?, so it gives no grid place and you start fifth\.$/,
      (_, reason) => `本圈成绩无效${reason ? `（${lapReasons[reason]}）` : ''}，你将从第五位发车。`],
  ];
  function translateMenu() {
    const walker = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (parent?.closest('[contenteditable]')) continue;
      if (parent?.closest('td') &&
          !parent.closest('#result td:nth-child(3), #result td:nth-child(5), .board td[colspan], .board td:nth-child(4)')) continue;
      const label = node.data.trim();
      let translated = menuText.get(label) ?? raceText.get(label) ?? label;
      if (translated === label && document.body.dataset.screen === 'controls' && parent?.matches('.value > span')) {
        translated = bindingValue(label);
      }
      if (node.previousSibling?.id === 'quali-difficulty') {
        translated = qualifyingPace(label);
      }
      if (parent?.id === 'suggest') {
        translated = nextRaceAdvice(label);
      }
      if (parent?.matches('#grid-place') && gridPlaces.includes(label)) {
        translated = `第 ${gridPlaces.indexOf(label) + 1} 位`;
      }
      if (parent?.matches('.place-big')) {
        translated = label.replace(/^(\d+)(?:st|nd|rd|th)$/, '第 $1 名');
      }
      for (const [pattern, replacement] of menuPatterns) {
        if (translated !== label) break;
        translated = label.replace(pattern, replacement);
      }
      if (translated !== label) node.data = node.data.replace(label, () => translated);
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

  const raceText = new Map(Object.entries({
    'YOUR NAME IS NOT SHOWN ON THE BOARDS': '你的名字未在排行榜上显示',
    'LAP NOT COUNTED: THE BOARDS REFUSED IT': '单圈成绩无效：排行榜拒绝了该成绩',
    'LAP NOT COUNTED: PAST THE TRACK LIMITS': '单圈成绩无效：驶出赛道',
    'LAP NOT COUNTED: THE REPLAY FOUND ANOTHER LAP': '单圈成绩无效：回放中的圈速不一致',
    'LAP NOT COUNTED: THE SERVER COULD NOT REPLAY IT': '单圈成绩无效：服务器无法播放回放',
    'LAP NOT COUNTED: THIS VERSION HAS NO BOARD': '单圈成绩无效：该版本没有排行榜',
    'LAP NOT SENT: TOO MANY LAPS': '提交的圈速记录过多，本圈未提交',
    'LAP NOT COUNTED: DRIVEN UNDER ANOTHER DRIVER': '单圈成绩无效：记录中的车手不一致',
    'LAP NOT COUNTED: THE RECORDING NAMES NO DRIVER': '单圈成绩无效：录像中没有车手名称',
    'LAP NOT COUNTED: RECORDED FOR ANOTHER BOARD': '单圈成绩无效：本圈属于其他排行榜',
    'LAP NOT COUNTED: THE RACE RAN TOO LONG FOR THE SERVER TO CHECK THIS LAP': '单圈成绩无效：比赛时间太长，服务器未能验证本圈',
    'LAP NOT COUNTED: THE SERVER RAN OUT OF TIME CHECKING IT': '单圈成绩无效：服务器验证超时',
    'LAP NOT COUNTED': '单圈成绩无效',
    'Ready in a moment': '即将就绪',
    'Warming up the track: drawing every corner once': '正在预载赛道弯道',
    'Between the corners': '弯道之间',
    'Starting the engine': '正在启动引擎',
    'Downloading the circuit': '正在下载赛道',
    'Setting out the circuit': '正在准备赛道',
    'Downloading the program': '正在下载程序',
    "Loading from this browser's saved copy": '正在从浏览器缓存加载',
    'The program comes first, then the circuit': '先加载程序，再加载赛道',
    'Your browser keeps what is downloaded: a later visit fetches little or nothing.':
      '浏览器会缓存已下载的资源，下次打开时通常无需重新下载。',
    'This step is slow the first time on some computers. Your browser keeps part of its work, so a later visit is usually quicker.':
      '部分电脑首次执行此步骤较慢。浏览器会缓存部分结果，下次打开通常更快。',
    'ONE FLYING LAP SETS YOUR RIVALS’ PACE': '跑完一圈即可设定对手速度',
    'PAUSE: SKIP TO THE RACE': '按暂停键跳过排位，直接比赛',
    'BACKSPACE: SKIP TO THE RACE': '按退格键跳过排位，直接比赛',
    'GHOST: YOUR BEST': '幽灵车：个人最快圈',
    'GHOST AT THE LINE': '幽灵车已在起跑线就位',
    'NO GHOST YET': '暂无幽灵车',
    'FINAL LAP': '最后一圈',
    'BACK ON THE ROAD': '已回到赛道',
    'NEW GHOST': '已更新幽灵车',
    'DID NOT FINISH': '未完成比赛',
    'GAMEPAD CONNECTED': '手柄已连接',
    'A NEW VERSION IS OUT: RELOAD THE PAGE TO GET IT': '已有新版本，重新加载页面即可更新',
    'QUALIFYING SKIPPED · YOUR RIVALS FIND YOUR PACE DURING THE FIRST LAP':
      '已跳过排位赛 · 对手会在第一圈适应你的速度',
  }));
  quickRace();
  translateMenu();
  const penaltyReasons = {
    'CORNER CUT': '抄近路', 'TRACK LIMITS': '驶出赛道',
    'PUT BACK ON THE ROAD': '重置到赛道', cut: '抄近路', wide: '驶出赛道',
  };
  function cornerName(corner) {
    const turn = /^turn (\d+)$/i.exec(corner);
    if (turn) return `第 ${turn[1]} 弯`;
    return {esses: 'S 弯', sweep: '高速弯', hairpin: '发夹弯', chicane: '减速弯'}[
      corner.toLowerCase().replace(/^the /, '')
    ] ?? corner;
  }
  function penaltyLabel(reason, corner) {
    return corner ? `${cornerName(corner)} · ${penaltyReasons[reason]}` : penaltyReasons[reason];
  }
  const racePatterns = [
    [/^Power -(\d+) %$/, '动力下降 $1%'],
    [/^(\d+) files$/, '$1 个文件'],
    [/^GOLD(?: (.+))?$/, '金牌 $1'],
    [/^SILVER(?: (.+))?$/, '银牌 $1'],
    [/^BRONZE(?: (.+))?$/, '铜牌 $1'],
    [/^FINISH\s+(\d+)(?:ST|ND)?$/, '完赛 · 第 $1 名'],
    [/^SECTOR (\d+)\s+(.+?)\s+BEST$/, '第 $1 赛段 · $2 · 最佳'],
    [/^SECTOR (\d+)\s+(.+)$/, '第 $1 赛段 · $2'],
    [/^LAP (.+?)\s+BEST LAP$/, '单圈 $1 · 最快圈'],
    [/^LAP (.+?)\s+NOT COUNTED: (TRACK LIMITS|PUT BACK ON THE ROAD)$/,
      (_, lap, reason) => `单圈 ${lap} · 成绩无效：${penaltyReasons[reason]}`],
    [/^(CORNER CUT|TRACK LIMITS)(?: AT (.+?))?: (?:gained ([\d.]+) s|no time gained), \+([\d.]+) s PENALTY$/,
      (_, reason, corner, gain, penalty) => {
        const advantage = gain ? `节省了 ${gain} 秒` : '未节省时间';
        return `${penaltyLabel(reason, corner)} · ${advantage} · 加罚 ${penalty} 秒`;
      }],
    [/^(CORNER CUT|TRACK LIMITS)(?: AT (.+?))?: LAP WILL NOT COUNT$/,
      (_, reason, corner) => `${penaltyLabel(reason, corner)} · 本圈成绩无效`],
    [/^(cut|wide)(?: (.+))?$/, (_, reason, corner) => penaltyLabel(reason, corner)],
    [/^LAP (.+)$/, '单圈 $1'],
  ];
  function translateRaceText(element) {
    const original = element.textContent.trim();
    const exact = raceText.get(original) ?? menuText.get(original);
    if (exact) {
      element.textContent = exact;
      return;
    }
    for (const [pattern, replacement] of racePatterns) {
      const translated = original.replace(pattern, replacement).trim();
      if (translated === original) continue;
      element.textContent = translated;
      return;
    }
  }
  const messages = document.getElementById('messages');
  const hudObserver = new MutationObserver(records => {
    for (const target of new Set(records.map(record => record.target))) {
      if (target === messages) {
        for (const message of messages.children) translateRaceText(message);
      } else {
        translateRaceText(target);
      }
    }
  });
  const hudLabels = document.querySelectorAll(
    '#wait-stage, #wait-detail, #wait-calm, #notice, #target, #ghost, #worn, #pen-why, #trial-box .tag'
  );
  for (const element of hudLabels) {
    translateRaceText(element);
    hudObserver.observe(element, {childList: true});
  }
  if (messages) hudObserver.observe(messages, {childList: true});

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
