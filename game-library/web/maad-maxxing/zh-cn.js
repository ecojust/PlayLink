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
    "STEER · SHOVE": "转向 · 撞击",
    "MIRRORED · SHOVE": "反向转向 · 撞击",
    "BACK · AHEAD": "后退 · 向前",
    "YAW": "偏航",
    "STEER": "转向",
    "HOLD": "按住",
    "SHOVE": "撞击",
    "SHOVE BACK": "反击",
    "TRAILER CAM": "电影镜头",
    "CHASE CAM": "追车镜头",
    "ONLY WAY THROUGH": "唯一的出路",
    "HIT THE ROW": "冲过车阵",
    "BY THE ROW": "沿车阵前进",
    "A: GAP": "A：冲向缺口",
    "GAP": "缺口",
    "D: GAP": "D：冲向缺口",
    "REAL-TIME · IN A BROWSER · NO MODELS · NO TEXTURES": "浏览器实时绘制 · 无外部模型或贴图",
    "CLICK TO PLAY THE TRAILER": "点击开始追逐",
    "THE CANYON": "峡谷",
    "KILLS": "击毁",
    "MAXX": "极限值",
    "SOUND": "声音",
    "CALM": "舒缓模式",
    "SUBTITLES": "字幕",
    "CAMERA": "视角",
    "CHASE": "追车",
    "TRAILER": "电影",
    "ON": "开",
    "OFF": "关",
    "PAUSED · ESC": "已暂停 · 按 Esc 继续",
    "SLAM": "猛撞",
    "SPACE": "空格",
    "BOOST": "加速",
    "ANY KEY": "任意键",
    "WRECKED": "车辆损毁",
    "NITRO": "氮气",
    "W: BOOST": "W：加速",
    "SPACE: SLAM": "空格：猛撞",
    "ANY KEY: AGAIN": "按任意键重试",
    "ANY KEY: DRIVE": "按任意键驾驶",
    "TOO SOON": "太早了",
    "ASSIST": "辅助",
    "SHIELD": "护盾",
    "GAME": "游戏",
    "DEMO": "演示",
    "FLASHING LIGHTS · PRESS ESC FOR CALM MODE": "画面含闪光 · 按 Esc 可开启舒缓模式",
    "↑ ↓ CHOOSE · ← → CHANGE": "上下选择 · 左右调整",
    "MAAD MAXXING": "狂野追逐",
    "MAAD": "狂野",
    "MAXXING": "追逐",
    "There is no road.": "这里没有路。",
    "There are no brakes.": "也没有刹车。",
    "There is only… maxxing.": "眼前只有……不断突破的极限。",
    "THE PLAIN": "荒原",
    "THE STORM": "风暴",
    "THE BONEYARD": "废船坟场",
    "THE SALT": "盐滩",
    "DESKTOP AND LAPTOP ONLY": "需要台式机或笔记本电脑",
    "Built for the big screen": "为大屏幕而作",
    "A buggy chase that plays like a movie trailer, drawn live in the browser with no models and no textures. It needs a keyboard and a desktop graphics chip: open this link on a Mac or PC in the latest Chrome, Edge or Safari.": "这是一场电影预告片式的越野车追逐，画面由浏览器实时生成，无需外部模型或贴图。请在配有键盘和桌面显卡的电脑上，用新版 Chrome、Edge 或 Safari 打开。",
    "WEBGPU REQUIRED": "需要 WebGPU",
    "This browser cannot run it": "此浏览器无法运行游戏",
    "MAAD MAXXING draws with WebGPU only: there is no fallback. Use the latest Chrome or Edge, or Safari 26 or later, on a Mac or PC with a capable graphics chip.": "本游戏使用 WebGPU 绘制画面。请在支持 WebGPU 的电脑上，使用新版 Chrome、Edge，或 Safari 26 及更高版本。",
    "no WebGPU adapter": "未检测到支持 WebGPU 的显卡",
    "navigator.gpu missing": "当前浏览器没有启用 WebGPU"
  },
  patterns: [
    [/^NEAR MISSES (\d+) · DODGES (\d+) · AIR ([.\d]+) S · PANELS LOST (\d+)$/, '擦车 $1 · 闪避 $2 · 腾空 $3 秒 · 受损部件 $4'],
    [/^WRECKED AT ([.\d]+) S$/, '第 $1 秒车辆损毁'],
    [/^WRECKED IN (.+)$/, (_, stage) => '车辆损毁于' + PlayLinkChinese.translate(stage)],
    [/^LAST RUN · MAXX (.+)$/, '上次极限值 $1'],
    [/^MAXX (\d+)%$/, '极限值 $1%'],
    [/^· MAXX (\d+)% · BEST (\d+)%$/, '· 极限值 $1% · 最佳 $2%'],
  ],
});
