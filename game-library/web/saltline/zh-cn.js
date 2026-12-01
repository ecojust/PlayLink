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
    "ACETYLENE": "乙炔",
    "AIM": "瞄准",
    "AIM toggles": "点按切换瞄准",
    "API 5L X52  273.1 x 12.5  HEAT 40719": "API 5L X52  273.1 x 12.5  炉号 40719",
    "APPROVAL REF   SL/PA-4207/19": "审批编号 SL/PA-4207/19",
    "ARCTIC  ·  ATLANTIC  ·  FEEDER": "北极航线 · 大西洋 · 支线运输",
    "ARGON": "氩气",
    "AUREL PACIFIC": "奥雷尔太平洋航运",
    "AUTHORISED PERSONNEL ONLY": "仅限授权人员入内",
    "AUTO": "自动",
    "AUTOMATED VEHICLES": "自动化车辆",
    "Accuracy": "命中率",
    "Aim": "瞄准",
    "All three dark. The boat is holding at the quay ladder, south end. Run.": "三条链路均已切断。接应船正在码头南端的梯子旁等候。快走！",
    "Attack": "攻击",
    "Audio": "音效",
    "Auto": "自动",
    "B4 WASTE": "四号泊位废料区",
    "BERTH 4": "四号码头",
    "BERTH 4 WORKSHOP": "四号泊位维修间",
    "BOAT STN 4": "四号船站",
    "Back": "返回",
    "Base": "基地",
    "Berth 4 · Debrief": "四号泊位 · 行动总结",
    "Boat": "接应船",
    "Breacher down": "突入队员倒下了",
    "Breacher is aboard. Saltline is dark. Good work.": "队员已登船，盐岸码头已离线。任务完成。",
    "Breacher, this is Control. The Harbormaster holds the berth. Cut its three uplinks — yard, shed, quay.": "这里是指挥部。港务系统控制着泊位，切断堆场、仓棚和码头的三条链路。",
    "CONTAINER SERVICES": "集装箱服务",
    "Camera": "镜头",
    "Checking the rifle": "正在检查装备",
    "Clean": "利落",
    "Click the view to capture the mouse": "点击画面锁定鼠标",
    "Close": "关闭",
    "Contact": "发现目标",
    "Contact —": "发现目标 ·",
    "Control": "指挥部",
    "Controls": "操作说明",
    "Controls at a glance": "操作速览",
    "Crouch": "蹲下",
    "Custom": "自定义",
    "Cut relay": "切断中继",
    "Cut the last relay": "切断最后一座中继站",
    "Cut the remaining": "切断剩余",
    "Cut the three uplink relays": "切断三座上行中继站",
    "DANGER": "危险",
    "DATE MANUFACTURED   03/2019": "生产日期 2019 年 3 月",
    "DEEP SEA  ·  REEFER  ·  BULK": "远洋 · 冷藏 · 散货",
    "DIESEL": "柴油",
    "Damage": "伤害",
    "Deploy": "出发",
    "Display": "显示",
    "Drag the right side": "拖动右半屏",
    "EAST": "东",
    "Empty": "弹匣已空",
    "Enter": "回车",
    "Enter fullscreen": "进入全屏",
    "Every surface, machine and sound is generated in your browser. Nothing is downloaded.": "场景、机械和声音均由浏览器实时生成。",
    "Exit fullscreen": "退出全屏",
    "FIRE": "射击",
    "FRAGILE": "易碎品",
    "Field of view": "视野范围",
    "Fire": "射击",
    "Fire · Aim · Reload · Jump on screen": "点按屏幕按钮射击、瞄准、装填或跳跃",
    "Flooding the apron": "正在生成码头积水",
    "Fullscreen": "全屏",
    "Fullscreen is not available here": "此处无法进入全屏",
    "GATE CONTROL": "闸门控制",
    "Gamepad": "手柄",
    "Get to the boat": "前往接应船",
    "Graphics": "画面",
    "Graphics quality": "画质",
    "HARBORMASTER UPLINK": "港务系统上行链路",
    "HI-VIS AND HELMET": "请穿反光背心并佩戴安全帽",
    "HIGH": "高",
    "HX-2 REFLEX": "HX-2 反射瞄具",
    "Hauled out of the water": "已离开水面",
    "Head": "头部",
    "High": "高",
    "Hold": "按住",
    "Hold FIRE, drag to track": "按住射击，拖动跟踪目标",
    "Hold USE at a relay": "靠近中继站并按住互动键",
    "IBC 1000 L": "IBC 1000 升",
    "IDENT NO   SLTU 402719 6": "识别码 SLTU 402719 6",
    "INTERMODAL  FREIGHT": "多式联运",
    "ISOLATE BEFORE SERVICE": "维护前请断开电源",
    "If the browser will not capture the mouse, hold a mouse button and drag to look (left also fires, right also aims). Arrow keys or": "若浏览器无法锁定鼠标，可按住鼠标拖动环视（左键同时射击，右键同时瞄准）。方向键或",
    "Invert Y": "反转纵向视角",
    "It has seen you. Gulls fly, Hounds walk. Put them down.": "你被发现了。注意空中的海鸥无人机和地面的猎犬机器人。",
    "JUMP": "跳跃",
    "Jump": "跳跃",
    "KEEP CLEAR": "请勿堵塞",
    "KEEP DRY": "保持干燥",
    "KELVAR  MARINE  REFRIGERATION": "凯尔瓦船用制冷",
    "Keyboard · Mouse": "键盘和鼠标",
    "LONGSHORE ARMS WORKS  ·  SALTLINE": "长岸装备厂 · 盐岸码头",
    "LOW": "低",
    "Left button": "左键",
    "Left thumb moves": "左拇指移动",
    "Left thumb, anywhere": "左半屏任意位置",
    "Loading tracers and smoke": "正在加载曳光和烟雾效果",
    "Loadout": "装备配置",
    "Look": "环视",
    "Look sensitivity": "视角灵敏度",
    "Loud": "强攻",
    "Low": "低",
    "Low ammo": "弹药不足",
    "MACHINE PARTS": "机械零件",
    "MAX 2000 KG / LEVEL": "每层限重 2000 千克",
    "MAX 2500 kg": "限重 2500 千克",
    "MAX GROSS": "最大总重",
    "MAX GROSS   30 480 KG": "最大总重 30480 千克",
    "MAX GROSS 30480 KG": "最大总重 30480 千克",
    "MEDIUM": "中",
    "Machines destroyed": "摧毁机械",
    "Main menu": "主菜单",
    "Master volume": "主音量",
    "Medium": "中",
    "Melee": "近战",
    "Messy": "险胜",
    "Mixing paint, rust and rain": "正在生成油漆、锈迹与雨水",
    "Mouse": "鼠标",
    "Mouse capture unavailable — move the mouse to look, rest it at a screen edge to keep turning · click fires · arrows or IJKL also turn": "鼠标无法锁定。移动鼠标环视，停在屏幕边缘持续转向，点击射击。方向键或 IJKL 也能转向。",
    "Mouse captured — Esc releases it": "鼠标已锁定，按 Esc 释放",
    "Mouse sensitivity": "鼠标灵敏度",
    "Move": "移动",
    "Music": "音乐",
    "NEXT EXAM   09/2027": "下次检验：2027 年 9 月",
    "NO PEDESTRIANS": "行人禁入",
    "NORDKAP LINE": "北角航运",
    "NORTH": "北",
    "NORTH-EAST": "东北",
    "NORTH-WEST": "西北",
    "NYY-J 4x95 mm2  500 m": "NYY-J 4×95 平方毫米 500 米",
    "OXYGEN": "氧气",
    "Objective": "任务目标",
    "Off": "关",
    "On": "开",
    "One relay dark. It felt that — machines inbound.": "已切断一座中继站。系统发现了，机械守卫即将赶到。",
    "Operation": "行动模式",
    "Operation on hold": "行动暂停",
    "PAC-9 Longshore": "PAC-9 长岸型",
    "PERSONNEL ONLY. PA-REG 44/7": "仅限工作人员 · PA-REG 44/7",
    "PROPANE": "丙烷",
    "PROPERTY OF PORT AUTHORITY — BERTH 4 ARMOURY": "港务局财产 · 四号泊位装备库",
    "Pause": "暂停",
    "Paused": "已暂停",
    "Phone": "手机",
    "Port Authority Breach Unit": "港务局突入小队",
    "Port Authority Breach Unit — one breacher, no backup": "港务局突入小队：孤身出击，没有后援",
    "Push the stick fully forward": "将摇杆完全向前推",
    "Quality": "画质",
    "Quality changes apply at once; shadows and reflections may take a moment to rebuild.": "画质设置立即生效，重新生成阴影和反射可能需要片刻。",
    "Quality was picked for this device (": "已为本机选择画质（",
    "R — Reload": "R · 装填",
    "RACKING TEST   150 KN": "横向刚性测试 150 千牛",
    "RLD": "装填",
    "Raising the cranes": "正在架设起重机",
    "Raising the terminal": "正在搭建码头",
    "Rating": "评价",
    "Ready": "就绪",
    "Redeploy": "再次出发",
    "Relay A — Yard": "A 中继站 · 堆场",
    "Relay B — Shed": "B 中继站 · 仓棚",
    "Relay C — Quay": "C 中继站 · 码头",
    "Relays": "中继站",
    "Relays cut": "已切断中继站",
    "Relays still live — the boat will not wait under fire": "仍有中继站在线，接应船无法停靠",
    "Reload": "装填",
    "Reloading": "正在装填",
    "Replay": "重玩",
    "Restart mission": "重新开始任务",
    "Resume": "继续游戏",
    "Resume recaptures the mouse.": "继续游戏后会重新锁定鼠标。",
    "Retries": "重试次数",
    "Retry": "重试",
    "Right button": "右键",
    "Right thumb": "右拇指",
    "Right thumb looks": "右拇指环视",
    "SAFETY APPROVAL PLATE": "安全认证铭牌",
    "SALTLINE": "盐线",
    "SALTLINE 04": "盐岸 04",
    "SALTLINE TERMINAL": "盐岸码头",
    "SALTLINE TERMINAL  B4-0271": "盐岸码头 B4-0271",
    "SOUTH": "南",
    "SOUTH-EAST": "东南",
    "SOUTH-WEST": "西南",
    "STACKING LOAD   192 000 KG": "堆码载荷 192000 千克",
    "STOWAGE. AUTHORISED BREACH": "货物配载 · 授权进入",
    "Saltline": "盐线",
    "Saltline Terminal · 05:42": "盐岸码头 · 05:42",
    "Saltline Terminal · Berth 4 · 05:42": "盐岸码头 · 四号泊位 · 05:42",
    "Saltline could not start:": "盐线无法启动：",
    "Saltline is dark": "码头系统已离线",
    "Settings": "设置",
    "Settings Menu": "设置菜单",
    "Sharp": "精准",
    "Signal lost": "信号中断",
    "Space": "空格",
    "Sprint": "冲刺",
    "Stacking containers": "正在堆放集装箱",
    "Steady": "稳健",
    "Sticks move and look · RT fire · LT aim · A jump · B crouch · X reload · Y cut relay · L3 sprint · Start pause.": "左右摇杆移动和环视，RT 射击，LT 瞄准，A 跳跃，B 蹲下，X 装填，Y 切断中继，L3 冲刺，Start 暂停。",
    "Surgical": "完美",
    "Survival": "生存模式",
    "TERN OCEANIC": "燕鸥远洋航运",
    "THIS SIDE UP": "此面向上",
    "The port’s security net has gone feral. Cut its three uplinks. Reach the boat.": "港口的安保系统失控了。切断三条上行链路，然后抵达接应船。",
    "Time": "时间",
    "Time survived": "生存时间",
    "Touch": "触屏",
    "Touch controls active": "触屏操作已启用",
    "Two dark. It is throwing everything it has left at you.": "已切断两座。系统正在派出所有剩余守卫。",
    "ULTRA": "极高",
    "USE": "互动",
    "Ultra": "极高",
    "Vitals": "生命状态",
    "WARNING — CLEAR CHAMBER BEFORE": "警告：操作前请清空弹膛",
    "WARNING: Multiple instances of Three.js being imported.": "警告：检测到多个 Three.js 实例。",
    "WEST": "西",
    "WIRING DIAGRAM  SLT-R4": "接线图 SLT-R4",
    "Waiting for first light": "正在等待晨光",
    "Waking the Harbormaster": "正在启动港务系统",
    "Waking the renderer": "正在启动渲染器",
    "Walk": "行走",
    "Weak point": "弱点",
    "Weapon": "武器",
    "You are hit hard. Get behind steel and breathe.": "伤势严重，快找掩体恢复。",
    "auto": "自动",
    "default": "默认",
    "fires.": "可射击。",
    "high": "高",
    "low": "低",
    "medium": "中",
    "mouse": "鼠标",
    "move": "移动",
    "sprint": "冲刺",
    "turn,": "可转向，",
    "ultra": "极高"
  },
  patterns: [
    [/^Cut the remaining (\d+) relays$/, '切断剩余 $1 座中继站'],
    [/^Cut relay (.+)$/, '切断中继站 $1'],
    [/^Relay (.+)$/, '中继站 $1'],
    [/^Contact — (.+)$/, '发现目标 · $1'],
    [/^Hold (.+?) — (.+)$/, (_, key, action) => '按住 ' + key + ' · ' + PlayLinkChinese.translate(action)],
    [/^Hold (.+)$/, '按住 $1'],
    [/^Quality was picked for this device \((.+?)\)\. Lower it if the frame rate struggles\.$/, (_, level) => '已为本机选择画质（' + ({low:'低',medium:'中',high:'高',ultra:'极高'}[level] || '默认') + '）。如画面卡顿，可调低画质。'],
    [/^Saltline could not start: (.+)$/, '盐线无法启动：$1'],
  ],
});
