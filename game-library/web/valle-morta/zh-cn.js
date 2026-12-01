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

PlayLinkChinese.install({
  strings: {
    "1 bandage": "一卷绷带",
    "11 shells, ready again after 70 s": "11 发炮弹，冷却 70 秒",
    "12 s at the controls": "可驾驶 12 秒",
    "14 s, ready again after 130 s": "持续 14 秒，冷却 130 秒",
    "16 s, ready again after 110 s": "持续 16 秒，冷却 110 秒",
    "16 texture units per shader": "每个着色器至少需要 16 个纹理单元",
    "2048 px textures": "2048 像素纹理",
    "25 s of fire": "持续射击 25 秒",
    "32 s, ready again after 90 s": "持续 32 秒，冷却 90 秒",
    "40 s, ready again after 80 s": "持续 40 秒，冷却 80 秒",
    "5 s of slow motion": "5 秒慢动作",
    "6 shells": "6 发炮弹",
    "8 s, ready again after 55 s": "持续 8 秒，冷却 55 秒",
    "8 shells, ready again after 80 s": "8 发炮弹，冷却 80 秒",
    "9 mm pistol": "9 毫米手枪",
    "A bigger bonus for bringing the haul out yourself.": "亲自撤离带回物资，可获得更高的额外奖励。",
    "A boosted leap over walls, the river and reaching hands.": "借力一跃，翻过墙壁、河流和感染者伸来的手。",
    "A boss every fifth wave": "每五波出现一名首领",
    "A compensator and a firmer grip.": "补偿器与更稳固的握把。",
    "A deeper box magazine under the action.": "加深的盒式弹匣。",
    "A flared magazine well and a practised thumb.": "加宽的弹匣口，让换弹更加顺手。",
    "A heavier stock and a brake keep the muzzle down.": "更稳重的枪托和制退器可减轻后坐力。",
    "A leap every 14 s": "每 14 秒可跳跃一次",
    "A light tank is set down beside you: drive it through the infected.": "一辆轻型坦克将空投至身旁，驾驶它冲破包围。",
    "A pack of runners, and they are fast": "一群疾行者正在快速逼近",
    "A recoil pad and a weighted fore-end.": "缓冲垫和配重前护木。",
    "A scoped rifle with a bipod comes along on every run.": "每次行动都可携带一把带瞄准镜和支架的步枪。",
    "A supply crate is close by": "附近有补给箱",
    "AIM": "瞄准",
    "AK rifle": "AK 步枪",
    "Abilities": "技能",
    "Abilities in Operation": "行动技能",
    "Abomination": "畸变体",
    "Accuracy": "命中率",
    "Adrenaline": "肾上腺素",
    "After every fifth cleared wave the helicopter returns for half a minute. Board it and keep everything plus a bonus; fall and keep half.": "每抵挡五波敌人，直升机会回来停留半分钟。成功登机可带走所有物资并获得额外奖励；若倒下，只能保留一半。",
    "Aim": "瞄准",
    "Aim assist": "辅助瞄准",
    "An automatic gun on a tripod covers your back until it runs dry.": "自动哨戒炮会掩护你，直至弹药耗尽。",
    "Applying a bandage": "正在包扎",
    "Armour": "护甲",
    "Armour-piercing rounds": "穿甲弹",
    "Arrow": "箭头",
    "Attack": "攻击",
    "Audio": "音效",
    "Back": "返回",
    "Bandage": "绷带",
    "Bandage capacity": "绷带容量",
    "Bandages go on faster and wounds close sooner.": "包扎更快，伤口恢复也更快。",
    "Bandaging": "正在包扎",
    "Banked": "已入库",
    "Barrel": "枪管",
    "Base": "基地",
    "Beacon": "信标",
    "Best wave": "最佳波次",
    "Better boots take the sting out of a long drop.": "更好的靴子能够减轻坠落伤害。",
    "Blades": "刀刃",
    "Board the helicopter and extract": "登上直升机撤离",
    "Body": "躯干",
    "Bolt": "枪栓",
    "Bolt-action rifle": "栓动步枪",
    "Boss wave": "首领来袭",
    "Brute": "蛮力怪",
    "Brute escort": "蛮力怪护卫",
    "Brutes among them: body shots barely slow them": "敌群中有蛮力怪，击中躯干很难让它们减速。",
    "Building the village": "正在搭建村庄",
    "Button size": "按钮大小",
    "Camera": "镜头",
    "Carried on every run": "每次行动都会携带",
    "Click to take aim": "点击瞄准",
    "Close": "关闭",
    "Complete": "已完成",
    "Controls": "操作说明",
    "Crates, helicopter": "补给箱与直升机",
    "Crouch": "蹲下",
    "Crouch / lie down": "蹲下／卧倒",
    "Crouch, hold to lie down": "点按蹲下，长按卧倒",
    "Crouched": "蹲姿",
    "Ctrl also crouches.": "也可按 Ctrl 蹲下。",
    "Damage": "伤害",
    "Death": "阵亡",
    "Deploy": "出发",
    "Deployable tank": "载具支援",
    "Display": "显示",
    "Dodge roll": "翻滚闪避",
    "Double shot": "双发射击",
    "Drag on the right half": "在屏幕右半边拖动",
    "Draw": "拔出",
    "Drilled hands change the magazine faster.": "训练有素，换弹更快。",
    "Duplex cartridges: two bullets per trigger pull, the second a little wide.": "双发弹药：每次射击发出两枚子弹，第二枚散布略大。",
    "Dynamic resolution": "动态分辨率",
    "Effects": "效果",
    "Eject": "退出",
    "Empty": "空",
    "Enter": "回车",
    "Equip": "装备",
    "Escape": "Esc",
    "Every hit sets the target alight for four seconds.": "每次命中会使目标燃烧四秒。",
    "Every stone, blade of grass and texture in this world is generated by code.": "这个世界中的每块石头、每片草叶和每张纹理都由程序生成。",
    "Everything you gather in the valley is worth more.": "在山谷中收集的物资更值钱。",
    "Everything you gathered came out with you, and a premium on top.": "所有物资都已带回，还获得了额外奖励。",
    "Exhaust": "排气口",
    "Extended magazines that stand proud of the grip.": "扩容弹匣可容纳更多弹药。",
    "Extended reserve": "额外储备",
    "Extra bandages in your pockets as you step off the skid.": "刚踏出直升机时，口袋里就多了几卷绷带。",
    "Extracted": "成功撤离",
    "Extraction": "撤离",
    "Extraction bonus": "撤离奖励",
    "Extraction premium": "撤离加成",
    "Extraction ·": "撤离 ·",
    "Eye": "眼睛",
    "FIRE": "射击",
    "Fell in the valley": "倒在山谷中",
    "Field dressings": "野战绷带",
    "Field of view": "视野范围",
    "Film grain": "胶片颗粒",
    "Fire": "射击",
    "Fire / aim": "射击／瞄准",
    "Fly in, gather salvage, get out alive, and build up your kit at Base.": "空降山谷，收集物资，活着撤离，再回基地整备。",
    "Forward insertion": "前线空降",
    "Fullscreen": "全屏",
    "GPU lacks:": "显卡缺少以下功能：",
    "Gamepad": "手柄",
    "Gathering clouds": "正在生成云层",
    "Graphics": "画面",
    "Grip": "握把",
    "Gun": "武器",
    "Half of what you gathered found its way back to Base.": "一半的物资已送回基地。",
    "Hammer": "击锤",
    "Handguard": "护木",
    "Hardened cores that do not stop at the first body.": "命中第一个目标后仍可穿透。",
    "Head": "头部",
    "Head shots": "爆头次数",
    "Healing speed": "恢复速度",
    "Health comes back only to the top of the segment you are in; bandages do the rest. Each cleared wave leaves a supply crate nearby with ammunition and bandages. A roll as you land halves a hard fall.": "生命值自动恢复到当前一格的上限，使用绷带可继续治疗。每波结束后，附近会出现装有弹药和绷带的补给箱。落地时翻滚可将坠落伤害减半。",
    "Helicopter inbound": "直升机即将抵达",
    "Helicopter inbound ·": "直升机接近中 ·",
    "High": "高",
    "Higher still, every 8 s": "跳得更高，每 8 秒一次",
    "Higher, every 11 s": "跳得更高，每 11 秒一次",
    "Hips": "髋部",
    "Hit": "命中",
    "Hold out. The helicopter returns after wave": "坚持住。直升机将在该波结束后返回",
    "Hold the large button, drag to keep turning": "按住大按钮并拖动以持续转向",
    "Hold the village against wave after wave, for as long as you last.": "守住村庄，尽可能久地抵挡一波又一波的敌人。",
    "Holster": "枪套",
    "Hotter loads that hit harder at every range.": "提升各距离下的伤害。",
    "How to play": "玩法说明",
    "Idle": "待机",
    "In slot": "已放入栏位",
    "Incendiary rounds": "燃烧弹",
    "Infected put down": "击倒感染者",
    "Insertion": "空降",
    "Invert vertical look": "反转纵向视角",
    "It charges in a straight line and pounds the ground: keep moving": "它会直线冲锋并猛击地面。保持移动！",
    "Its graphics chip lacks": "显卡缺少",
    "JUMP": "跳跃",
    "Jump": "跳跃",
    "Jump pack": "跳跃背包",
    "Keyboard · Mouse": "键盘和鼠标",
    "Landing zone:": "降落区：",
    "Leave the valley": "离开山谷",
    "Left button": "左键",
    "Left the run": "已退出行动",
    "Left thumb anywhere on the left half": "左拇指放在屏幕左半边任意位置",
    "Lighter webbing and stronger legs.": "轻便的携行装备让脚步更轻快。",
    "Loadout": "装备配置",
    "Longer magazines, fewer pauses in the worst moments.": "弹匣容量增加，危急时刻不必频繁换弹。",
    "Look": "环视",
    "Look sensitivity": "视角灵敏度",
    "Lost in the valley": "未能撤离",
    "Low": "低",
    "Lowers the render scale for a moment when the frame rate drops": "帧率下降时，暂时降低渲染比例。",
    "Magazine": "弹匣",
    "Main menu": "主菜单",
    "Mark the ground within": "在范围内标记地面",
    "Master volume": "主音量",
    "Match-grade loads for the long shot.": "提升远距离射击威力。",
    "Max": "最大",
    "Maximum health": "生命上限",
    "Medium": "中",
    "More spare ammunition flown in, more taken from every crate.": "获得更多备用弹药，每个补给箱中的弹药也会增加。",
    "More to lose before you fall.": "倒下之前可以承受更多伤害。",
    "Mortar": "迫击炮",
    "Mortar barrage": "迫击炮支援",
    "Mouse": "鼠标",
    "Mouse sensitivity": "鼠标灵敏度",
    "Move": "移动",
    "Move / look": "移动／环视",
    "Music": "音乐",
    "Music by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0. Roll and landing foley by dklon (opengameart.org), CC BY 3.0.": "音乐：Kevin MacLeod（incompetech.com），授权协议 CC BY 4.0。翻滚与落地音效：dklon（opengameart.org），授权协议 CC BY 3.0。",
    "Muzzle": "枪口",
    "Neck": "颈部",
    "Needs the": "需要",
    "Next pickup after wave": "下次接应波次",
    "Next run starts at wave": "下次行动起始波次",
    "Next weapon / pick one": "切换／选择武器",
    "Next:": "下一项：",
    "No open ground for the drop ahead": "前方没有适合空投的空地",
    "No room to set the gun down": "这里没有空间部署哨戒炮",
    "No room to stand up here": "这里没有空间站起",
    "Not fitted yet": "尚未装备",
    "Nothing banked yet. Fly in, gather salvage, and bring it back out.": "还没有储备物资。进入山谷，收集物资并安全带回。",
    "Nothing more you can carry": "无法再携带更多物资",
    "Off": "关",
    "On": "开",
    "On the ground": "地面上",
    "One shot in the thigh and the world slows while your hands stay fast.": "使用后进入慢动作，你的操作仍保持原速。",
    "Open a crate / board": "打开补给箱／登机",
    "Open the supply crate": "打开补给箱",
    "Operation": "行动模式",
    "Out of ammunition, switch weapon": "弹药耗尽，请切换武器",
    "Overpressure loads for the side arm.": "提升副武器伤害。",
    "Patient pilot": "耐心的飞行员",
    "Pause": "暂停",
    "Paused": "已暂停",
    "Phone": "手机",
    "Phone high": "手机高画质",
    "Plates that take a share of every blow.": "护甲能分担每次受到的伤害。",
    "Preparing shaders": "正在编译着色器",
    "Preparing the valley": "正在生成山谷",
    "Progress is kept between runs": "行动进度会保留",
    "Prone": "卧姿",
    "Push the stick to its edge": "将摇杆推到底",
    "Quality": "画质",
    "Raising the mountains": "正在生成山峦",
    "Receiver": "机匣",
    "Recent runs": "近期行动",
    "Recoil control": "后坐力控制",
    "Reload": "装填",
    "Reload speed": "装填速度",
    "Reloading": "正在装填",
    "Render scale": "渲染比例",
    "Replay": "重玩",
    "Resume": "继续游戏",
    "Retry": "重试",
    "Return to base": "返回基地",
    "Rifle": "步枪",
    "Right button": "右键",
    "Roar": "咆哮",
    "Room for more bandages on the belt.": "腰带可以携带更多绷带。",
    "Run": "行动",
    "Run abandoned": "已放弃行动",
    "Runner": "疾行者",
    "Runner pack": "疾行者群",
    "Salvage": "物资",
    "Salvage gathered": "收集到的物资",
    "Salvage rights": "物资回收权",
    "Second wind": "重整旗鼓",
    "Selector": "选择器",
    "Sentry": "哨戒炮",
    "Sentry gun": "哨戒炮",
    "Settings": "设置",
    "Settings Menu": "设置菜单",
    "Show frame rate": "显示帧率",
    "Skip the quiet opening and begin at a later wave.": "跳过平静的开局，从更高波次开始。",
    "Slam": "重击",
    "Slide": "滑行",
    "Softer landings": "缓冲着陆",
    "Something far bigger is coming with them": "有什么更庞大的东西正随它们而来",
    "Space": "空格",
    "Sprint": "冲刺",
    "Sprint / jump": "冲刺／跳跃",
    "Sprint speed": "冲刺速度",
    "Starting renderer": "正在启动渲染器",
    "Steel cores carry on through the body in front.": "击中前方目标后仍可穿透。",
    "Stock": "枪托",
    "Stripper clips ready on the belt.": "腰带上备有弹夹。",
    "Supplies": "补给",
    "Supplies ·": "补给 ·",
    "Supply priority": "优先补给",
    "Survival": "生存模式",
    "Tank": "坦克",
    "Tap / hold the lower chevrons": "点按／长按下方箭头",
    "Tap the ammunition read-out": "点按弹药显示",
    "Tap the prompt that appears": "点按出现的提示",
    "Tap their rings": "点按技能圆环",
    "The browser took the graphics chip away from the game, usually because the page was in the background or memory ran short. Reload to continue.": "图形渲染中断，通常是页面进入后台或内存不足所致。请重新加载以继续。",
    "The button under pause": "暂停键下方的按钮",
    "The crates dropped between waves carry more ammunition.": "每波结束投下的补给箱会包含更多弹药。",
    "The eye button, tap again to lower": "点击眼睛按钮瞄准，再点一次放下",
    "The game needs WebGL2, which this browser or device does not offer. A current Chrome, Safari, Firefox or Edge will run it.": "此浏览器或设备不支持 WebGL 2。请使用新版 Chrome、Safari、Firefox 或 Edge。",
    "The graphics were reset": "图形系统已重置",
    "The health segment you are in starts to refill sooner after a blow.": "受到攻击后，当前一格生命值会更快开始恢复。",
    "The helicopter has left": "直升机已飞离",
    "The helicopter waits": "直升机等候",
    "The helicopter waits longer at the landing zone.": "直升机会在降落区停留更久。",
    "The next wave is gathering": "下一波敌人正在集结",
    "The valley is quiet for a moment": "山谷暂时恢复了平静",
    "The valley waits.": "山谷正等着你。",
    "The view slows a little over an infected": "准星经过感染者时，视角会略微减速。",
    "The war emptied this valley. Something else moved in.": "战火让山谷空无一人。如今，有别的东西住进来了。",
    "This browser cannot show Valle Morta": "此浏览器无法显示《死亡山谷》",
    "This device cannot run Valle Morta": "此设备无法运行《死亡山谷》",
    "Time": "时间",
    "Time survived": "生存时间",
    "Touch": "触屏",
    "Trigger": "扳机",
    "Try again": "再试一次",
    "Tungsten cores go through a whole column of them.": "可穿透整列敌人。",
    "Tuning graphics": "正在调整画质",
    "Turn back, the valley is sealed beyond this point": "请返回，前方已超出行动范围",
    "Turn your phone sideways": "请横屏游玩",
    "Turret": "炮塔",
    "Two bullets per shot": "每次发射两枚子弹",
    "Ultra": "极高",
    "Unlock": "解锁",
    "Up to three abilities come along on a run. Click a slot to clear it.": "每次行动最多携带三种技能，点击栏位可清空。",
    "Upgrade": "升级",
    "Use a bandage": "使用绷带",
    "VALLE MORTA": "死亡山谷",
    "Valle Morta": "死亡山谷",
    "Valle Morta is played in landscape.": "本游戏需要横屏游玩。",
    "Waking the valley": "正在唤醒山谷",
    "Walk": "步行",
    "Walker": "徘徊者",
    "Wave": "波次",
    "Wave cleared": "本波已结束",
    "Wave reached": "到达波次",
    "Waves cleared": "抵挡波数",
    "Weapon": "武器",
    "Weapons": "武器",
    "You fell in the valley": "你倒在了山谷中",
    "Your runs are listed here with what each one brought back.": "这里记录了每次行动以及带回的物资。",
    "at the start": "出发时",
    "bandage": "绷带",
    "in crates": "补给箱内",
    "mouse": "鼠标",
    "move": "移动",
    "roll": "翻滚",
    "salvage": "物资",
    "sprint": "冲刺",
    "stance": "姿态",
    "the meadow south of the river": "河流南面的草地",
    "the village square": "村庄广场",
    "use": "互动"
  },
  patterns: [
    [/^Wave (\d+) · (\d+) down · (.+)$/, '第 $1 波 · 已击倒 $2 个 · $3'],
    [/^Wave (\d+) · (\d+) down$/, '第 $1 波 · 已击倒 $2 个'],
    [/^Wave (\d+) is close$/, '第 $1 波即将到来'],
    [/^wave (\d+)$/i, '第 $1 波'],
    [/^(\d+) left · (\d+) down$/, '剩余 $1 个 · 已击倒 $2 个'],
    [/^Best wave (\d+) · (\d+) of (\d+) runs? extracted · ([\d,]+) infected put down$/, '最佳成绩：第 $1 波 · $3 次行动中成功撤离 $2 次 · 击倒 $4 个感染者'],
    [/^(.+) down$/, (_, enemy) => '已击倒' + PlayLinkChinese.translate(enemy)],
    [/^Next: (.+)$/, (_, value) => '下一级：' + PlayLinkChinese.translate(value)],
    [/^([+−–-]?\d+) s$/, '$1 秒'],
    [/^\+([\d,]+) salvage$/, '+$1 份物资'],
    [/^([\d,]+) salvage · the helicopter returns after wave (\d+)$/, '获得 $1 份物资 · 直升机将在第 $2 波结束后返回'],
    [/^([\d,]+) salvage · the helicopter is inbound to (.+)$/, (_, amount, place) => '获得 ' + amount + ' 份物资 · 直升机正飞往' + PlayLinkChinese.translate(place)],
    [/^The helicopter waits (\d+) seconds: board it, or stay and fight on$/, '直升机会停留 $1 秒，可登机撤离或留下继续战斗'],
    [/^Extraction · (\d+) m$/, '撤离点 · $1 米'],
    [/^Helicopter inbound · (\d+) m$/, '直升机正在接近 · $1 米'],
    [/^· (\d+) m$/, '· $1 米'],
    [/^(\d+) infected approaching$/, '$1 个感染者正在接近'],
    [/^(\d+) infected put down$/, '击倒了 $1 个感染者'],
    [/^(\d+) salvage banked · best wave (\d+)$/, '已储备 $1 份物资 · 最佳成绩：第 $2 波'],
    [/^Next pickup after wave (\d+)$/, '下一次接应在第 $1 波结束后'],
    [/^Hold out\. The helicopter returns after wave (\d+)$/, '坚持住！直升机将在第 $1 波结束后返回'],
    [/^Next run starts at wave (\d+)$/, '下次行动将从第 $1 波开始'],
    [/^Helicopter inbound · (.+)$/, '直升机即将抵达 · $1'],
    [/^(\d+) (rifle rounds|sniper rounds|bandages?|shells)$/, (_, n, kind) => n + ({'rifle rounds':' 发步枪弹', 'sniper rounds':' 发狙击弹',bandage:' 卷绷带',bandages:' 卷绷带',shells:' 发炮弹'})[kind]],
    [/^In slot ([G45])$/, '栏位 $1'],
    [/^(\d+) s, ready again after (\d+) s$/, '持续 $1 秒，冷却 $2 秒'],
  ],
});
