// Offline Simplified Chinese for ports whose upstream UI draws its own text.
(() => {
  const ignored = 'script,style,noscript,template,textarea,[contenteditable="true"],[translate="no"]';
  const attributes = ['title', 'placeholder', 'aria-label', 'alt'];
  let translate = text => text;
  let installed = false;

  function install({ strings, patterns = [] }) {
    if (installed) return;
    installed = true;

    function lookup(text) {
      if (Object.prototype.hasOwnProperty.call(strings, text)) return strings[text];
      const normalized = text.replace(/\s+/g, ' ');
      if (Object.prototype.hasOwnProperty.call(strings, normalized)) return strings[normalized];
      for (const [pattern, replacement] of patterns) {
        if (pattern.test(text)) return text.replace(pattern, replacement);
      }
      return text;
    }
    translate = value => {
      if (typeof value !== 'string') return value;
      const text = value.trim();
      if (!text) return value;
      let result = lookup(text);
      if (result === text && text.includes('\n')) {
        result = text.split('\n').map(line => translate(line)).join('\n');
      }
      return result === text ? value : value.replace(text, () => result);
    };

    // Canvas games often use measureText to wrap the same labels they draw.
    const proto = globalThis.CanvasRenderingContext2D?.prototype;
    if (proto) {
      for (const method of ['fillText', 'strokeText', 'measureText']) {
        const original = proto[method];
        proto[method] = function (value, ...args) {
          return original.call(this, translate(value), ...args);
        };
      }
    }

    // The observer also receives our writes. A translated label can still match
    // a dynamic pattern (for example numbers and unit abbreviations).
    const lastText = new WeakMap();
    const lastAttributes = new WeakMap();

    function textNode(node) {
      if (lastText.get(node) === node.data) return;
      const parent = node.parentElement;
      if (!parent || parent.closest(ignored)) return;
      const result = translate(node.data);
      if (result === node.data) return;
      // With no value attribute an option uses its label as the submitted value.
      if (parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.setAttribute('value', parent.value);
      lastText.set(node, result);
      node.data = result;
    }

    function attribute(el, name) {
      const old = el.getAttribute(name);
      const written = lastAttributes.get(el);
      if (!old || written?.get(name) === old) return;
      const next = translate(old);
      if (old !== next) {
        const values = written || new Map();
        values.set(name, next);
        if (!written) lastAttributes.set(el, values);
        el.setAttribute(name, next);
      }
    }

    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) return textNode(node);
      if (node.nodeType !== Node.ELEMENT_NODE || node.closest(ignored)) return;
      for (const name of attributes) attribute(node, name);
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(child) {
          return child.nodeType === Node.ELEMENT_NODE && child.matches(ignored)
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        },
      });
      while (walker.nextNode()) {
        const child = walker.currentNode;
        if (child.nodeType === Node.TEXT_NODE) textNode(child);
        else for (const name of attributes) attribute(child, name);
      }
    }

    document.documentElement.lang = 'zh-CN';
    visit(document.documentElement);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') textNode(record.target);
        else if (record.type === 'attributes') {
          if (!record.target.closest(ignored)) attribute(record.target, record.attributeName);
        } else for (const node of record.addedNodes) visit(node);
      }
    }).observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes,
    });
  }
  globalThis.PlayLinkChinese = { install, translate: text => translate(text) };
})();

function penaltyPlace(corner) {
  if (!corner) return '';
  const turn = /^turn (\d+)$/i.exec(corner);
  if (turn) return `第 ${turn[1]} 弯 · `;
  const name = {esses: 'S 弯', sweep: '高速弯', hairpin: '发夹弯', chicane: '减速弯'}[
    corner.toLowerCase().replace(/^the /, '')
  ] ?? corner;
  return `${name} · `;
}

const gridPlaces = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const gridPlace = place => Number(place) || gridPlaces.indexOf(place) + 1;
const noLeaderboardLap = '本场没有完成单圈，排行榜未收录本场成绩。';
const rivalLevel = level => level === 'the gentlest level' ? '最低难度' : `难度 ${level.split(' ')[1]}/10`;

function nextRaceAdvice(text) {
  return text
    .replace(/Fixed level (\d+) of 10 is about your pace\./, '固定难度 $1/10 与你的速度相当。')
    .replace(/Your best lap was ([\d:.]+): a rival at level (\d+) of 10 laps about as fast \(this one was level (\d+)\)\. Choose "Fixed level \2" under Difficulty\./,
      '你的最快圈是 $1，与难度 $2/10 的对手速度相当（本场难度为 $3）。可在「难度」中选择「固定难度 $2」。')
    .replace(/Started (\w+), finished (\w+): (\d+) places? (gained|lost)\./,
      (_, start, finish, count, change) => `第 ${gridPlace(start)} 位发车，第 ${gridPlace(finish)} 名完赛，${change === 'gained' ? '上升' : '下降'} ${count} 位。`)
    .replace(/Started and finished (\w+)\./,
      (_, place) => `发车和完赛均为第 ${gridPlace(place)} 位。`)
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
      (_, initial, faster, next) => `本场跳过排位赛，对手以${rivalLevel(initial)}起步${faster ? '，你的速度超过了他们' : ''}。根据本场表现，下场对手设为${rivalLevel(next)}。参加排位赛可按圈速决定发车顺序。`)
    .replace(/No lap finished this race, so nothing went on the leaderboard\.$/, noLeaderboardLap);
}

PlayLinkChinese.install({
  strings: {
    "Throttle": "油门",
    "Brake / reverse": "刹车／倒车",
    "Steer left": "向左转",
    "Steer right": "向右转",
    "Handbrake": "手刹",
    "Change up": "升挡",
    "Change down": "降挡",
    "Back on the road": "返回赛道",
    "Change view": "切换视角",
    "Sound on / off": "声音开关",
    "Full screen": "全屏",
    "Space": "空格",
    "Back": "返回",
    "Start": "开始",
    "Down": "向下",
    "Left": "向左",
    "Right": "向右",
    "Home": "主画面",
    "Far chase": "远距离跟车",
    "Near chase": "近距离跟车",
    "Bonnet": "引擎盖视角",
    "Bumper": "保险杠视角",
    "Current": "当前",
    "A: V8, raspy": "A：沙哑的 V8",
    "B: V10, howling": "B：高亢的 V10",
    "C: Turbo six": "C：涡轮增压六缸",
    "C (old overrun)": "C（旧版回火声）",
    "Auto": "自动",
    "Low": "低",
    "Medium": "中",
    "High": "高",
    "Picture detail lowered to keep the frame rate up: this device is running slow frames. It comes back by itself when there is room. To choose: Options, Display, Detail.": "图片细节降低以保持帧速率 :此设备正在运行缓慢的帧。当有空间时它会自行返回。要选择: 选项、 显示、 细节 。",
    "Low frame rate? For smoother driving, choose Medium or Low in Options, Display, Detail.": "低帧速率?对于更平滑的驱动，请在选项、显示、细节中选择中度或低度。",
    "Picture detail back to full.": "图片细节全部恢复 。",
    "PLAYER": "玩家",
    "say on: true to hand the car to the autopilot, on: false to take it back": "说:真的把车交给自动驾驶员 说:假的要把它拿回来",
    "Your warm-up reaction:": "热身反应时间：",
    "Already saved in this browser:": "当前浏览器已缓存：",
    "MB, nothing to download again": "MB，无需再次下载",
    "· about": "·关于",
    "Ready in a moment": "即将就绪",
    "Warming up the track: drawing every corner once": "正在预热赛道，逐一绘制每个弯道",
    "Between the corners": "转角之间",
    "Starting the engine": "正在启动引擎",
    "Downloading the circuit": "正在下载赛道",
    "Setting out the circuit": "正在布置赛道",
    "Downloading the program": "正在下载程序",
    "Loading from this browser's saved copy": "正在读取浏览器缓存",
    "The program comes first, then the circuit": "先载入程序，再载入赛道",
    "Your browser keeps what is downloaded: a later visit fetches little or nothing.": "浏览器会缓存已下载的数据，下次游玩无需重新下载全部内容。",
    "This step is slow the first time on some computers. Your browser keeps part of its work, so a later visit is usually quicker.": "这个步骤在一些计算机上是第一次缓慢的。您的浏览器保留了它的一部分工作，所以以后的访问通常更快 。",
    "The game has lost this computer's graphics, so it cannot go on here. Try Chrome or Edge, up to date, with hardware acceleration on (in the browser's settings, under System), and open the page again.": "图形设备连接已中断，游戏无法继续。请更新 Chrome 或 Edge，在浏览器的「系统」设置中开启硬件加速，然后重新打开此页面。",
    "The game has lost this computer's graphics, so it cannot go on here.": "图形设备连接已中断，游戏无法继续。",
    "Nothing has moved for a while: the game may not be able to start on this computer's graphics. Try Chrome or Edge, up to date, with hardware acceleration on (in the browser's settings, under System), and open the page again.": "加载已停滞一段时间，当前图形设备可能无法启动游戏。请更新 Chrome 或 Edge，在浏览器的「系统」设置中开启硬件加速，然后重新打开此页面。",
    "Nothing has moved for a while: the game may not be able to start on this computer's graphics.": "加载已停滞一段时间，当前图形设备可能无法启动游戏。",
    "Try Chrome or Edge, up to date, with hardware acceleration on (in the browser's settings, under System), and open the page again.": "请更新 Chrome 或 Edge，在浏览器的「系统」设置中开启硬件加速，然后重新打开此页面。",
    "GAMEPAD CONNECTED": "手柄已连接",
    "Enter": "回车",
    "Escape": "Esc",
    "Backspace": "退格",
    "Space bar": "空格",
    "Off": "关",
    "Fixed level": "固定等级",
    "Difficulty": "难度",
    ": your seven rivals keep level": ":你的七个对手保持平稳",
    "Easy, Normal and Hard make them follow your pace instead.": "放松，正常和难 让他们跟随你的步伐。",
    ": your seven rivals follow your pace": ":你的七个对手跟随你的步伐",
    "than your pace": "比你的脚步",
    ". Your pace is taken from your qualifying lap, or from your first race": "你的步调从你的合格赛跑，或从你的首场赛跑",
    "After Hard come Fixed level 1 to 10: rivals at one pace whatever you do.": "硬来之后 固定的1到10级:无论你做什么，对手都以一个速度进行.",
    "Driver name": "车手名",
    "throttle ·": "加速 ·",
    "brake ·": "刹车 ·",
    "steer ·": "转向 ·",
    "handbrake ·": "手刹 ·",
    "back on the road · Esc pause": "返回赛道 · Esc 暂停",
    "Right trigger throttle · left trigger brake · left stick steer ·": "右扳机加速 · 左扳机刹车 · 左摇杆转向 ·",
    "back on the road · Start pause": "返回赛道 · START 暂停",
    "Your best": "个人最佳",
    "I finished": "我以",
    "in Tachyon Sprint": "完成了《超光速冲刺》，",
    ", best lap": "最快圈：",
    ". Beat that.": "来挑战我的纪录吧。",
    "Tachyon Sprint": "超光速冲刺",
    "TACHYON SPRINT": "超光速冲刺",
    "One hill circuit. Seven rivals. Or the clock.": "一条山地赛道。挑战七名对手，或与时间赛跑。",
    "To drive": "驾驶操作",
    "Race": "比赛",
    "Seven rivals in the same car,": "与七名对手驾驶相同车型，",
    "from a standing start under the lights.": "在信号灯下静止发车。",
    "A first race begins with one qualifying lap alone, or straight from fifth on the grid.": "可先单独跑一圈排位赛，或直接从第五位发车。",
    ": your rivals were last set at": ":你的对手最后被设定为:",
    "Time trial": "计时赛",
    "Flying laps alone against the ghost of your best lap, for a gold, silver or bronze time.": "独自飞驰，追逐个人最佳圈的幻影车，争取金、银、铜牌成绩。",
    "Leaderboard": "排行榜",
    "The world and country boards: each driver's best lap in a race (its penalties added), a time trial or qualifying. And your own records.": "世界和乡村板:每个车手在比赛中的最佳轮圈(加上罚则)，时间试验或资格测试。还有你自己的记录。",
    "Options": "设置",
    "Difficulty and laps, driving aids and keys, camera and units, volumes and the engine you hear, and your driver name.": "困难和圈，驾驶辅助器和钥匙， 相机和单位，卷数和引擎，你听到的， 和你的司机名。",
    "Share": "分享",
    "Send the game to friends, or post it: a link that always opens the newest version.": "将游戏发送给朋友，或发布:一个总是打开最新版本的链接.",
    "SHARE": "分享",
    "Tachyon Sprint, to friends or on social media": "Tachyon Sprint 给朋友或社交媒体",
    "Copied": "已复制",
    "Copy link": "复制链接",
    "The game's address, to paste anywhere:": "游戏的地址，在任何地方粘贴:",
    "Post on X": "发布到 X",
    "Opens X in a new tab with this post, to send or change:": "在新标签中打开X ， 以发送或更改 :",
    "WhatsApp": "怎样?",
    "Opens WhatsApp in a new tab with this message, to choose who gets it:": "使用此信件的新标签打开 WhatsApp， 选择谁得到它 :",
    "More ways…": "更多分享方式……",
    "This system's own ways to share: mail, messages and the apps that take a link.": "使用系统分享菜单，通过邮件、消息或其他应用分享游戏链接。",
    "RACE": "比赛",
    "The hill circuit · eight cars · a standing start": "山地赛道 · 八辆赛车 · 静止发车",
    "Qualify, then race": "先排位，再比赛",
    "First, qualifying: one flying lap alone, about a minute and a half. Its time is your place on the grid among your seven rivals' laps, and they are set to the pace you show.": "先独自跑一圈排位赛，约需一分半钟。圈速决定你的发车位次，对手也将按你的速度调整难度。",
    "Or race now: from fifth, and they find your pace during the first lap.": "也可直接从第五位发车，对手会根据你第一圈的速度调整难度。",
    "Race now": "立即比赛",
    "Straight to the grid, fifth of eight. Your rivals find your pace during the first lap.": "直接到电网，八分之五你的对手在第一圈发现你的脚步",
    "A standing start under the lights:": "在灯光下站着开始:",
    "against seven others in the same car.": "和同一辆车上的另外七人对战",
    "Your qualifying lap of": "你的合格赛跑",
    "stands: you start where it puts you among your rivals' laps.": "站着:你从它把你放在对手的圈子里开始。",
    "Without a qualifying lap you start fifth of eight.": "没有合格赛跑，你从八场的第五场开始",
    "Qualify again": "重新认证( E)",
    "One flying lap alone: its time is your place on the grid, and your rivals are set to the pace it shows.": "单飞一圈:它的时间是你的位置在网格上，你的对手被设定在它显示的速度上.",
    "Laps": "拖拉机",
    "How long the race is: about": "比赛时间有多长:",
    "minutes at a good pace.": "几分钟的速度很快。",
    "TIME TRIAL": "计时赛",
    "The hill circuit · alone · against your best": "孤山环路 孤山环路 孤山环路",
    "Flying laps alone against the ghost of your own best lap. The clock starts when you cross the line.": "单飞一圈，对着自己最好的一圈的幽灵，越线时钟开始.",
    "OPTIONS": "设置",
    "How many laps a race is. The time trial is flying laps without end.": "跑多少圈 时间考验是飞几圈，没有结束",
    "Damage": "损伤",
    "Marks only": "仅显示痕迹",
    "Full": "完整损伤",
    "Full: a hard blow slows the car for the rest of the race. Marks only: it shows on the car and costs nothing.": "完整损伤：严重碰撞会让赛车在本场余下时间减速。仅显示痕迹：只留下外观损伤，不影响车速。",
    "Country": "国家或地区",
    "Driving": "驾驶",
    "Anti-lock brakes": "防抱死刹车",
    "Keeps the wheels turning under hard braking, so the car still steers.": "紧急制动时防止车轮抱死，保持转向能力。",
    "Traction control": "牵引力控制",
    "Holds back the throttle when the rear wheels spin. Low lets the car slide a little.": "后轮打滑时限制油门。调低后允许车身略微滑动。",
    "Stability control": "车身稳定控制",
    "Brakes a wheel to catch a slide before it becomes a spin.": "对单个车轮施加制动，防止侧滑发展成失控旋转。",
    "Gears": "挡位",
    "By hand": "手动",
    "Automatic": "自动",
    "By hand: change up and down yourself (": "以手:上下变身(手.",
    ", or the pad's shoulders).": "，或垫肩).",
    "Racing line": "建议行车线",
    "Corners": "仅弯道",
    "A line drawn on the road, red where to brake. Corners: only near each corner.": "路边画一条线，红色的刹车地点 角落:每个角落都靠近",
    "Change…": "更改...",
    "Choose the key or the pad's button for each action.": "为每个动作选择密钥或垫子按钮 。",
    "Display": "显示",
    "Camera": "视角",
    "Where the race is seen from.": "赛场从哪里看的",
    "changes it while driving.": "开车时换个位置",
    "The game fills the screen.": "游戏充屏.",
    "does the same at any time.": "随时都一样。",
    "Detail": "画质",
    "Auto ·": "自动 !",
    "Auto (": "自动( A)",
    "Auto is drawing": "自动绘图",
    "Part of a change takes effect after a restart.": "部分更改在重启后生效。",
    "Only part of": "仅限部分",
    "is drawn yet. For all of it, choose the row below: Restart with this detail.": "正在绘制。对于全部内容，请选择下面的行:用此细节重新开始。",
    "Restart with this detail": "以这个细节重新开始",
    "Not needed": "无需重启",
    "Restart": "重新开始",
    "Not needed now: the game is drawing every part of the detail chosen. After Detail is changed, this loads the game again so every part of the new one applies.": "现在不需要: 游戏正在绘制所选细节的每个部分。在细节更改后， 游戏再次加载，因此新游戏的每个部分都适用 。",
    "Loads the game again so every part of": "重新装入游戏，所以每个部分",
    "applies. Until then only part of it is drawn.": "应用。在此之前，只绘制其中的一部分。",
    "Show frame rate": "显示帧率",
    "Frames drawn a second, in the corner below the dashboard, on the title and while driving.": "框架画了一秒钟，在仪表板下方的角落，在标题和驾驶时.",
    "Speed in": "速度进入",
    "The speed on the dashboard.": "仪表板上的速度。",
    "Readout for developers": "开发者的读取",
    "Sound": "声音",
    "Master volume": "总音量",
    "Every sound at once.": "每声一时.",
    "Car": "赛车",
    "Your engine, tyres and the road, and the rivals round you.": "你的引擎声、胎噪、路噪，以及周围对手的声音。",
    "Effects and menus": "音效和菜单",
    "The start lights, a lap, a penalty, and moves in the menus.": "起跑信号、圈速提示、罚时和菜单操作的声音。",
    "Menu music": "菜单音乐",
    "The music in the menus. A race has none.": "仅在菜单中播放，比赛时不播放。",
    "Engine sound": "引擎声",
    "Which recording your car's engine is: C, the turbo six, unless another is chosen.": "选择赛车的引擎录音，默认是 C：涡轮增压六缸。",
    "Sound test": "音效测试",
    "Hear each…": "逐项试听……",
    "Every sound the game has, each alone, with when it plays.": "分别试听游戏中的所有音效，并了解播放时机。",
    "SOUND TEST": "音效测试",
    "Nothing playing": "当前未播放",
    "The sounds are still loading…": "正在加载音效……",
    "Engine": "引擎",
    "Tyres": "轮胎",
    "Road": "路面",
    "Hits": "碰撞",
    "Stop": "停止",
    "Stops the sound playing.": "停止播放当前音效。",
    "Each sound is heard alone, as loud as the game plays it at its loudest from the": "每一个声音都是单独听到的， 响得就像游戏中的声音一样响亮。",
    "CONTROLS": "操控",
    "Escape always pauses as well. The pad's left stick always steers.": "Esc 始终可暂停，手柄左摇杆始终可转向。",
    "Press a key or a button…": "按下键盘或手柄上的按键……",
    "· pad": "· 手柄",
    "Press the key or the pad's button for": "为此操作按下键盘或手柄按键：",
    "now. Escape keeps what it was.": "。按 Esc 保留原设置。",
    "Choose it, then press the key or the pad's button for": "选择操作后，按下要绑定的键盘或手柄按键：",
    ". The new one takes the place of the keys it had.": "。新按键会替换原来的绑定。",
    "More": "更多",
    "Pause": "暂停",
    "Press a pad button…": "请按手柄按键……",
    "Escape · pad": "Esc · 手柄",
    "Put all back as they were": "恢复默认设置",
    "Every key and button as the game first had them.": "将键盘和手柄的按键恢复为初始设置。",
    "QUALIFIED": "已取得排位成绩",
    "The lap did not count": "本圈成绩无效",
    ": you": "：你",
    ", so it gives no grid place and you start fifth.": "，本圈无法取得发车位，你将从第五位发车。",
    "Your lap": "你的圈速",
    "not counted": "成绩无效",
    ": your rivals are set": "：对手难度为",
    ", at": "，等级为",
    ", as before this lap": "，与本圈前相同",
    ", read from how you drove this lap as": "，根据本圈驾驶表现评定为",
    "The lap could not be read: you start fifth.": "无法读取圈速，你将从第五位发车。",
    "Your rivals stay at": "对手难度保持为",
    "Your rivals will find your pace during the first lap of the race.": "对手将根据你第一圈的速度调整难度。",
    "You": "你",
    "on the grid": "发车位",
    "on pole": "杆位",
    "of eight · your lap": "／8 人 · 你的圈速",
    "Qualifying": "排位赛",
    "Lap": "圈数",
    "Gap": "差距",
    ", read from this lap's corners as": "，根据本圈过弯表现评定为",
    "To the grid": "前往发车区",
    "Leave for the menu": "返回菜单",
    "PAUSED": "已暂停",
    "Resume": "继续",
    "Back to the": "返回",
    "time trial": "计时赛",
    "qualifying lap": "排位圈",
    "where you left it.": "，从暂停处继续。",
    "Skip qualifying: race now": "跳过排位，立即比赛",
    "The race now. Your rivals are set to what this lap has shown so far, or find your pace in the first lap. Backspace does this while driving.": "立即开始正赛。对手会按本圈表现或正赛首圈表现调整速度。驾驶时按退格键也可跳过排位。",
    "The qualifying lap again from the start.": "重新开始排位圈。",
    "The race again from the lights. The places of this one are lost.": "从起跑灯重新开始比赛。当前名次将丢失。",
    "Ends this": "结束本次",
    "and goes back to the title.": "并返回标题画面。",
    "RESULT": "比赛结果",
    "Leave": "离开",
    "Race again": "再赛一场",
    "Playing": "正在播放",
    "A NEW VERSION IS OUT: RELOAD THE PAGE TO GET IT": "发现新版本，请刷新页面更新",
    "Choose": "选择",
    "Change": "调整",
    "Select": "确认",
    "Page": "翻页",
    "Esc": "Esc",
    "LEFT STICK STEER · RT THROTTLE · LT BRAKE · A HANDBRAKE · RB / LB GEARS · X BACK ON THE ROAD · Y VIEW · START PAUSE": "左侧钢铁 RT 喉咙 超大刹车 一台手提车 RB / LB 枪 X 返回公路 Y VEW 开始PAUSE",
    "THROTTLE ·": "喉咙#",
    "BRAKE ·": "刹车 !",
    "STEER ·": "变身...",
    "HANDBRAKE ·": "汉布拉克",
    "BACK ON THE ROAD ·": "回到路边上",
    "VIEW · ESC PAUSE": "ESC PAUSE( 西班牙语)",
    "Gamepad": "手柄",
    "Aids set for": "驾驶辅助适用于",
    "a pad": "手柄",
    ": change them in Options": "：可在设置中更改。",
    "pause 0": "暂停 0",
    "the gentlest level": "最低难度",
    "of 10": "／10 级",
    "from level": "起始等级",
    "Easy": "简单",
    "about 3 s a lap slower than your pace": "大约3英里一圈 慢于你的脚步",
    "Normal": "普通",
    "at your pace": "以你的速度前进",
    "Hard": "困难",
    "about 2 s a lap quicker than your pace": "每圈比你快约 2 秒",
    "QUALIFYING SKIPPED · RIVALS SET TO WHAT THE LAP SHOWED: LEVEL": "已跳过排位赛 · 已按本圈表现设置对手等级：",
    "OF 10": "／10 级",
    "QUALIFYING SKIPPED · YOUR RIVALS FIND YOUR PACE DURING THE FIRST LAP": "已跳过排位赛 · 对手将在首圈按你的速度调整难度",
    "pause 1": "暂停 1",
    "SECTOR": "计时段",
    "BEST": "最佳",
    "TRACK LIMITS": "赛道边界",
    "PUT BACK ON THE ROAD": "已回到赛道",
    "went past the track limits": "驶出了赛道",
    "were put back on the road": "被重置到赛道",
    "LAP": "圈数",
    "BEST LAP": "最快圈速",
    "NOT COUNTED:": "成绩无效：",
    "CORNER CUT": "切弯",
    "no time gained": "未获得时间优势",
    "s PENALTY": "秒罚时",
    ": LAP WILL NOT COUNT": "：本圈成绩无效",
    "FINAL LAP": "最后一圈",
    "FINISH": "冲线",
    "BACK ON THE ROAD": "返回赛道",
    "NEW GHOST": "新的幻影车纪录",
    "Power -": "电源 -",
    "OUT": "退赛",
    "LEADER": "领跑",
    "ms a frame": "毫秒／帧",
    "ONE FLYING LAP SETS YOUR RIVALS’ PACE": "以一圈飞驰圈的成绩决定对手的速度",
    "PAUSE: SKIP TO THE RACE": "暂停：跳至正赛",
    "BACKSPACE: SKIP TO THE RACE": "退格：跳至正赛",
    "GOLD": "金牌",
    "SILVER": "银牌",
    "BRONZE": "铜牌",
    "GHOST: YOUR BEST": "幻影车：个人最佳圈",
    "GHOST AT THE LINE": "幻影车在起跑线",
    "NO GHOST YET": "尚无幻影车",
    "DID NOT FINISH": "未完赛",
    "Did not finish": "未完赛",
    "Still racing": "仍在比赛",
    "s penalty": "秒罚时",
    "Driver": "车手",
    "Race time": "比赛用时",
    "Best lap": "最快圈",
    "DNF": "未完赛",
    "· race time": "· 比赛用时",
    "· best lap": "· 最快圈",
    "· started": "· 发车位",
    "of 10 is about your pace.": "10是关于你的速度。",
    "Your best lap was": "你的最快圈为",
    ": a rival at level": ": 级别上的对手",
    "of 10 laps about as fast (this one was level": "大约10圈( 大约10圈) (这个是水平)",
    "). Choose \"Fixed level": "。选择“已关闭的级别”",
    "Started": "开始",
    ", finished": "完成时",
    "Started and finished": "开始和完成",
    "No qualifying lap, so this race began with your rivals at": "没有资格赛，所以这场比赛开始于你的对手",
    ", and you were quicker than that field": "你比那个球场还快",
    ". From how you drove it, your rivals are set at": "从你驾驶它的方式，你的对手被设置在",
    "for the next race. A qualifying lap also gives you a grid place by your time.": "下一场比赛 合格赛跑也给你一个位置",
    "You won": "你获胜了",
    "your rivals are already at": "你们的对手已经到了",
    ", the quickest, and stay there.": "最快的，就呆在那里。",
    "your rivals get quicker for the next race, still at the gentlest level (about": "你的对手在接下来的比赛中跑得更快， 仍然处于最温和的级别(大约",
    "s a lap quicker).": "跑得更快一点.",
    "your rivals step up for the next race,": "你们的对手在下一场比赛中登场，",
    "Off the podium:": "下台时:",
    ", and stay there.": "呆在这里。",
    "your rivals ease for the next race, still at the gentlest level (about": "你们的对手在下一场比赛中，在最温和的比赛中，是容易的。",
    "s a lap slower).": "慢一点",
    "your rivals ease for the next race,": "你们的对手在下一场比赛中是容易的，",
    "On the podium: your rivals stay at": "在讲台上:你们的对手留在",
    "Win, and they step up.": "赢了，他们就挺身而出。",
    "None": "无",
    "THAT NAME IS NOT ALLOWED ON THE BOARDS: CHANGE IT IN OPTIONS": "此车手名无法上榜，请到设置中更改。",
    "YOUR LAP": "你的圈速",
    "THE LEADERBOARDS": "排行榜",
    "A clean lap in qualifying": "排位赛中的有效圈",
    "A lap in a race": "正赛中的一圈",
    "A clean lap in the time trial": "计时赛中的有效圈",
    ": put it on the world board": "：上传至世界榜",
    "The world board and your country's": "世界榜和地区榜",
    "Name": "名字",
    "TYPE IT": "输入名字",
    "Done": "完成",
    "Skip": "跳过",
    ".item, .back": ". 项， 背面",
    "Type a name first (up to ten letters, digits, spaces or dashes), or Skip.": "先输入一个名称(最多十个字母、数字、空格或破折号)，或跳过。",
    ": ON THE WORLD AND": "关于世界和",
    "BOARDS": "董事会",
    "NOT ON THE BOARDS: JOIN FROM THE LEADERBOARD OR OPTIONS": "不在董事会上: 参加讨论或选择",
    "Tab": "标签",
    "LAPS AFTER FOUR MINUTES ARE NOT RANKED: RESTART FOR A BOARD TIME": "过了四分钟后， 董事会议暂停了",
    "No lap finished this race, so nothing went on the leaderboard.": noLeaderboardLap,
    "not counted: past the track limits": "未计数: 超过音轨限制",
    "not counted: the replay found another lap": "未计数: 重播找到了另一圈",
    "not counted: the server could not replay it": "未计数 : 服务器无法重放",
    "not counted: this version has no board": "未计数:此版本没有棋盘",
    "not sent: too many laps": "未发送: 轮数过多",
    "not counted: driven under another driver": "未计数 :在另一个驱动器下驱动",
    "not counted: the recording names no driver": "未计数 :没有驱动程序的记录名称",
    "not counted: recorded for another board": "未计数: 记录到另一个棋盘",
    "not counted: the race ran too long for the server to check this lap": "未计数 : 比赛运行太长， 服务器无法检查此圈 。",
    "not counted: the server ran out of time checking it": "未计数 : 服务器检查时间已耗尽",
    "YOUR NAME IS NOT SHOWN ON THE BOARDS": "你的名字未在排行榜显示",
    "LAP NOT COUNTED: THE BOARDS REFUSED IT": "圈速无效：排行榜拒绝了本次成绩",
    "in the world": "世界排名",
    "NEW BEST": "新纪录",
    "VERIFIED": "已验证",
    "X-Race-Key": "X 光线键",
    "Loading…": "正在装入...",
    "Not on the boards: choose Join the boards to give a name and a country.": "不在董事会上:选择加入董事会以给出姓名和一个国家.",
    "The boards do not know this driver yet: they did not take its registration. What this browser keeps:": "棋盘尚不知道这个驱动程序:他们没有接受它的注册。此浏览器所保存的 :",
    "Not counted": "成绩无效",
    "Not sent": "未发送",
    "Best": "最佳",
    "Counted": "已计入",
    "Date": "日期",
    "Mode": "模式",
    "Time": "用时",
    "No laps yet: set a time in a race, the time trial or qualifying.": "尚无圈速。可在正赛、计时赛或排位赛中创造首个成绩。",
    "Offline: the board cannot be reached now. Try again later.": "当前无法连接排行榜，请稍后重试。",
    "No laps yet.": "尚无圈速。",
    "Join the boards": "加入排行榜",
    "LEADERBOARD": "排行榜",
    "Each driver's best lap · race laps with their penalties added": "每个车手的最好圈 比赛圈加罚",
    "World": "全球",
    "Refresh": "刷新",
    "My records": "我的纪录",
    "W or ↑ drives, S or ↓ brakes and reverses, A and D or ← and → steer.": "W 或 ↑ 加速，S 或 ↓ 刹车和倒车，A、D 或 ←、→ 转向。",
    "Space is the handbrake. Escape pauses.": "空格使用手刹，Esc 暂停。",
    "R puts you back on the road.": "R 将赛车复位到赛道。",
    "C changes the view: four of them, from far behind to the bumper.": "C 切换视角：从远距离跟车到保险杠，共四种。",
    "Qualify for a grid place by your time, or race now from fifth.": "可按排位赛圈速决定发车位置，也可直接从第五位发车。",
    "After the Sweep, 520 m of straight into the Hairpin: the tightest corner of the lap.": "经过大弯后，有 520 米直道通向本赛道最急的发卡弯。",
    "Turn 1, the Esses, the Sweep, the Hairpin, the Chicane, then Turns 6, 7 and 8.": "依次经过 1 号弯、S 弯、大弯、发卡弯、减速弯，最后是 6、7、8 号弯。",
    "Seven rivals in the same car: places are won on the brakes and the line.": "七名对手使用相同的赛车。把握刹车时机、选好路线即可争取领先。",
    "Time trial: flying laps against the ghost of your best, for gold, silver or bronze.": "计时赛：追逐个人最佳圈的幻影车，争取金、银、铜牌成绩。",
    "A gamepad works too: press any button on it.": "也支持手柄，按手柄任意键即可使用。",
    "This visit": "本次纪录",
    "Best ever": "历史最佳",
    "Press Space, or click, to light them again.": "按空格或单击，让信号灯重新亮起。",
    "Jump start: you went before the lights went out. Again.": "抢跑：信号灯还没熄灭。再试一次。",
    "The page was busy: again.": "页面繁忙，请重试。",
    "Under a tenth: a guess, not a reaction. Again.": "不到十分之一秒，这次更像是猜测。再试一次。",
    "The track is warming up, so the lights wait for the race: you will see them again on the grid.": "赛道正在预热，信号灯会等到正式比赛再亮起。",
    "This browser cannot draw the game. Open it in Chrome or Edge on a computer.": "当前浏览器无法绘制游戏，请在电脑上使用 Chrome 或 Edge 打开。",
    "LinkedIn": "已链接",
    "Instagram": "内存",
    "Facebook": "脸书",
    "this app": "此应用程序",
    "Or open it in your phone's own browser: in": "或者在手机的浏览器里打开它: in",
    ", tap the ··· menu and choose \"Open in browser\".": "，点击 QQ 菜单并选择“在浏览器中打开”。",
    "This browser cannot reach your computer's graphics, so the game cannot start here.": "当前浏览器无法启用图形加速，游戏无法启动。",
    "On Linux: a current Chrome, with up-to-date graphics drivers. If it still cannot, open chrome://flags, turn on \"Unsafe WebGPU Support\" and \"Vulkan\", and restart Chrome.": "Linux 用户请更新 Chrome 和显卡驱动。若仍无法启动，请在 chrome://flags 中开启“Unsafe WebGPU Support”和“Vulkan”，然后重启 Chrome。",
    "On a Mac: a": "在一个Mac: a",
    "On Windows: a": "在 Windows 上: a",
    "Try a": "试试看",
    "current Chrome or Edge with hardware acceleration on (its Settings, under System), and": "当前 Chrome 或边缘， 并有硬件加速度( 其设置，在系统下) ，以及",
    "the graphics drivers": "图形驱动程序",
    "up to date.": "最新数据。",
    "· it will most likely stop the same way": "· 可能仍会因显卡不受支持而停止",
    "Tachyon Sprint: a racing game for a computer with a keyboard. Open this there:": "Tachyon Sprint: 一台带有键盘的计算机的赛车游戏。 打开它:",
    "AbortError": "中止错误",
    "Tachyon Sprint, for my computer": "塔奇永冲刺，我的电脑",
    "This browser has no WebGPU, which the game is drawn with.": "当前浏览器不支持游戏渲染所需的 WebGPU。",
    "GPU device lost:": "GPU 设备丢失 :",
    "Built for a keyboard and a big screen. Play it on a computer.": "本作适合键盘和大屏幕，请在电脑上游玩。",
    "Send the link to my computer": "将链接发送到我的电脑",
    "Try it here anyway": "仍要在此尝试",
    "· a large download": "· 需下载较多数据",
    "Place": "名次",
    "Ahead": "前车",
    "Behind": "后车",
    "WRONG WAY": "逆向行驶",
    "Last": "上一圈",
    "Penalty": "罚时",
    "Gear": "挡位",
    "Revs × 1000": "转速 × 1000",
    "back on the road": "返回赛道",
    "to reverse": "倒车",
    "PAUSE": "巴拉圭",
    "· ESC": "教育、体育和文化部",
    "· START": "· 裁减战略武器条约",
    "Downloading the game": "正在下载游戏",
    "Warm up while it loads: the race starts under these lights. Press Space when they go out.": "加载时先热身：灯光熄灭即为发车信号，此时按空格。",
    "Main menu": "主菜单",
    "Drive": "驾驶",
    "RESULTS": "比赛成绩",
    "Controls": "操作",
    "Thr​​ottle": "油门",
    "Keys and buttons": "按键设置",
    "Qualify": "参加排位赛",
    "Keys": "键盘",
    "Timing": "计时",
    "A new best": "刷新个人纪录",
    "Tachyon Sprint: a racing game in the browser, built by AI agents. 0-100 km/h in 1.8 s.": "超光速冲刺是一款由 AI 智能体开发的浏览器赛车游戏：零百加速仅需 1.8 秒。",
    "AT": "发生于"
  },
  patterns: [
    [/^(?:Fixed level \d+ of 10|Your best lap was|Started |No qualifying lap,|You won|Off the podium:|On the podium:).+$/, nextRaceAdvice],
    [/^Power -(\d+) %$/, '动力下降 $1%'],
    [/^FINISH\s+(\d+)(?:ST|ND|RD|TH)?$/, '完赛 · 第 $1 名'],
    [/^SECTOR (\d+)\s+(.+?)\s+BEST$/, '第 $1 赛段 · $2 · 最佳'],
    [/^SECTOR (\d+)\s+(.+)$/, '第 $1 赛段 · $2'],
    [/^LAP (.+?)\s+BEST LAP$/, '单圈 $1 · 最快圈'],
    [/^LAP (.+?)\s+NOT COUNTED: (TRACK LIMITS|PUT BACK ON THE ROAD)$/,
      (_, time, reason) => `单圈 ${time} · 成绩无效：${reason === 'TRACK LIMITS' ? '驶出赛道' : '重置到赛道'}`],
    [/^(CORNER CUT|TRACK LIMITS)(?: AT (.+?))?: (?:gained ([\d.]+) s|no time gained), \+([\d.]+) s PENALTY$/,
      (_, reason, corner, gain, penalty) => `${penaltyPlace(corner)}${PlayLinkChinese.translate(reason)} · ${gain ? `节省了 ${gain} 秒` : '未节省时间'} · 加罚 ${penalty} 秒`],
    [/^(CORNER CUT|TRACK LIMITS)(?: AT (.+?))?: LAP WILL NOT COUNT$/,
      (_, reason, corner) => `${penaltyPlace(corner)}${PlayLinkChinese.translate(reason)} · 本圈成绩无效`],
    [/^\+(\d+(?:\.\d+)?) s penalty$/, '加罚 $1 秒'],
    [/^\+(\d+) lap$/, '落后 $1 圈'],
    [/^(\d+) drivers? in the world$/, '全球共有 $1 名车手'],
    [/^Auto \((High|Medium|Low)\)$/, (_, quality) => `自动（${PlayLinkChinese.translate(quality)}）`],
    [/^Auto · (\d+)%$/, '自动 · $1%'],
    [/^Lap (\d+)(.*)$/, '第 $1 圈$2'],
    [/^(Gold|Silver|Bronze) (.+)$/, (_, medal, score) => PlayLinkChinese.translate(medal) + ' ' + score],
  ],
});
