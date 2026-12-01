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
    "Horizon Drive": "地平线驾驶",
    "Starting engine": "正在启动引擎",
    "Shanghai · Pudong": "上海 · 浦东",
    "An endless alpine highway": "无尽的山间公路",
    "Loading": "正在加载",
    "Ready": "准备就绪",
    "Left indicator": "左转向灯",
    "Right indicator": "右转向灯",
    "Tyres sliding": "轮胎打滑",
    "Headlights": "车灯",
    "Headlights · L": "车灯 · L",
    "Autopilot · P": "自动驾驶 · P",
    "Autopilot": "自动驾驶",
    "Gear": "挡位",
    "Instruments": "仪表",
    "Clear": "晴朗",
    "Overcast": "阴天",
    "Rain": "雨天",
    "Thunderstorm": "雷暴",
    "Fog": "雾天",
    "Journey": "行程",
    "Trip": "小计里程",
    "Odo": "总里程",
    "Chase": "跟随",
    "Far": "远景",
    "Hood": "引擎盖",
    "Cockpit": "驾驶舱",
    "Cinematic": "电影镜头",
    "Orbit": "环绕",
    "Obsidian": "曜石黑",
    "Glacier White": "冰川白",
    "Alpine Silver": "高山银",
    "Nardo Grey": "纳多灰",
    "Rosso": "烈焰红",
    "Lava Orange": "熔岩橙",
    "Signal Yellow": "信号黄",
    "Racing Green": "赛车绿",
    "Midnight Blue": "午夜蓝",
    "Azure": "蔚蓝",
    "Frozen": "固定",
    "Real": "实时",
    "Fast": "快速",
    "Lapse": "延时",
    "Dawn": "黎明",
    "Noon": "正午",
    "Golden": "金色时刻",
    "Dusk": "黄昏",
    "Night": "夜间",
    "Low": "低",
    "Medium": "中",
    "High": "高",
    "Ultra": "极高",
    "Blue hour": "蓝调时刻",
    "Sunrise": "日出",
    "Morning": "清晨",
    "Midday": "中午",
    "Afternoon": "下午",
    "Golden hour": "黄金时刻",
    "Sunset": "日落",
    "Time of day": "时刻",
    "Time presets": "预设时刻",
    "Passage of time": "时间流速",
    "Weather": "天气",
    "Storm": "暴雨",
    "Camera": "视角",
    "Units": "单位",
    "Reset car": "复位车辆",
    "Factory finish": "原厂涂装",
    "Paint colour": "车漆颜色",
    "Graphics quality": "画质",
    "Sound": "声音",
    "Volume": "音量",
    "Close settings": "关闭设置",
    "Photo mode": "拍照模式",
    "Hide HUD": "隐藏仪表",
    "Controls": "操作",
    "Driving": "驾驶",
    "Paint": "车漆",
    "Graphics": "画面",
    "Audio": "音频",
    "Settings": "设置",
    "Drive": "驾驶",
    "Throttle": "油门",
    "Brake, then reverse": "刹车，停车后倒车",
    "Steer": "转向",
    "Space": "空格",
    "Handbrake": "手刹",
    "View": "视角",
    "Next camera": "切换视角",
    "Chase, far, hood, cockpit, cinematic, orbit": "跟随、远景、引擎盖、驾驶舱、电影、环绕",
    "Hide interface": "隐藏界面",
    "Pause": "暂停",
    "World": "环境",
    "Time forward one hour": "向前拨一小时",
    "Next weather": "切换天气",
    "Sound on or off": "开启或关闭声音",
    "This card": "此说明卡",
    "Hold Gas to drive and Brake to stop, then reverse": "按住油门前进。按住刹车，停车后可倒车。",
    "Tap Autopilot to hand over the wheel": "点按“自动驾驶”交出方向盘",
    "Headlights, tap the lamp symbol": "点按车灯图标切换车灯",
    "Photo mode, with a shutter that saves": "在拍照模式按快门保存照片",
    "Hide the interface from Settings": "可在设置中隐藏界面",
    "Time of day, weather, paint, graphics and sound": "时刻、天气、车漆、画面和声音",
    "Gamepad: right trigger throttle, left trigger brake, left stick steer, A handbrake, Y camera, X autopilot.": "手柄：右扳机加速，左扳机刹车，左摇杆转向；A 手刹，Y 切换视角，X 自动驾驶。",
    "Drag the view to look around in the orbit camera and in photo mode.": "环绕视角和拍照模式下，拖动画面即可环顾四周。",
    "Close controls help": "关闭操作说明",
    "Controls help": "操作说明",
    "Autopilot is driving. Press the pedals to take over.": "自动驾驶中，踩下踏板即可接管。",
    "Hold the pedals to drive.": "按住踏板驾驶。",
    "Photo": "拍照",
    "Hide": "隐藏",
    "All controls": "所有操作",
    "Resume": "继续",
    "Paused": "已暂停",
    "Composition grid": "构图网格",
    "Cinema letterbox": "宽银幕黑边",
    "Next weather · Y": "切换天气 · Y",
    "Save photo": "保存照片",
    "Next camera · C": "切换视角 · C",
    "Leave photo mode": "退出拍照模式",
    "Leave photo mode · V": "退出拍照模式 · V",
    "Photo mode · drag to look around": "拍照模式 · 拖动画面环顾四周",
    "Photo mode · drag to look around · V to leave": "拍照模式 · 拖动画面环顾四周 · 按 V 退出",
    "Could not save the photo": "照片保存失败",
    "Photo saved": "照片已保存",
    "Steer left": "向左转",
    "Steer right": "向右转",
    "Brake and reverse": "刹车和倒车",
    "Brake": "刹车",
    "Gas": "油门",
    "Driving controls": "驾驶操作",
    "Enable sound": "开启声音",
    "Show interface": "显示界面",
    "Interface hidden": "界面已隐藏",
    "H to show": "按 H 显示",
    "Tap for sound": "点按开启声音",
    "Click or press any key for sound": "单击或按任意键开启声音",
    "Actions": "操作",
    "Autopilot engaged": "已开启自动驾驶",
    "You have control": "已切换为手动驾驶",
    "autopilot off": "自动驾驶已关闭",
    "Headlights on": "车灯已开启",
    "Headlights off": "车灯已关闭",
    "Sound off": "声音已关闭",
    "Sound on": "声音已开启",
    "Back in your lane": "车辆已回到车道",
    "Painting the sky": "正在绘制天空",
    "Building the waterfront": "正在构建滨水区",
    "Laying city streets": "正在铺设城市街道",
    "Raising mountains": "正在生成山脉",
    "Laying asphalt": "正在铺设路面",
    "Building roadside": "正在布置路旁景物",
    "Growing forests": "正在生成树林",
    "Calling traffic": "正在生成车流",
    "Polishing paintwork": "正在绘制车漆",
    "Setting the weather": "正在生成天气",
    "Grading the picture": "正在调整色彩",
    "Preparing Lujiazui": "正在准备陆家嘴",
    "Streaming the valley": "正在载入山谷",
    "Compiling shaders": "正在编译着色器",
    "cycles through chase, hood, cockpit and cinematic cameras": "循环切换跟随、引擎盖、驾驶舱和电影视角",
    "hands the wheel to the autopilot, or takes it back": "切换自动或手动驾驶",
    "opens photo mode, with time of day and a clean frame": "进入拍照模式，调整时刻并隐藏界面",
    "moves the sun forward an hour, Y changes the weather": "让时间前进一小时，按 Y 切换天气",
    "mutes the sound, H hides the interface": "切换静音，按 H 隐藏界面",
    "The autopilot drives until you touch the pedals": "踩下踏板可接管自动驾驶",
    "Settings holds time of day, weather, paint and sound": "可在设置中调整时刻、天气、车漆和声音",
    "Photo mode saves the view without the interface": "拍照模式会保存不带界面的画面"
  },
  patterns: [
    [/^([A-Z]) (cycles through|hands the wheel|opens photo mode|moves the sun|mutes the sound)(.*)$/, (_, key, verb, rest) => key + '：' + PlayLinkChinese.translate(verb + rest)],
    [/^Camera: (.+)$/i, (_, value) => '视角：' + PlayLinkChinese.translate(value)],
    [/^Weather: (.+)$/i, (_, value) => '天气：' + PlayLinkChinese.translate(value)],
  ],
});
