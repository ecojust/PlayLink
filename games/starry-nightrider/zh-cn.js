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
    "Superman": "超人式腾空",
    "No-hander": "脱把",
    "Tailwhip": "甩尾",
    "Double": "两连",
    "Triple": "三连",
    "Quad": "四连",
    "Backflip": "后空翻",
    "Front flip": "前空翻",
    "Big air": "高空腾跃",
    "Space": "空格",
    "Escape": "逃逸",
    "Tab": "标签",
    "Enter": "回车",
    "night café": "夜间咖啡馆",
    "market square": "集市广场",
    "Saint-Martin": "圣马丁",
    "Saint-Paul": "圣保罗",
    "Sainte-Anne": "圣安娜",
    "Saint-Rémy": "圣雷米",
    "Notre-Dame": "圣母院",
    "Saint-Trophime": "圣特罗菲姆",
    "Sainte-Marthe": "圣玛尔特",
    "Saint-Julien": "圣朱利安",
    "Saint-Césaire": "圣塞泽尔",
    "Sainte-Claire": "圣克莱尔",
    "Saint-Roch": "圣罗克",
    "Saint-Honorat": "圣奥诺拉",
    "Saint-Vincent": "圣文森特",
    "Sainte-Lucie": "圣露西",
    "Café de la Gare": "车站咖啡馆",
    "Café de l’Alcazar": "阿尔卡萨咖啡馆",
    "Café du Forum": "论坛咖啡馆",
    "Café des Étoiles": "星辰咖啡馆",
    "Café de Minuit": "午夜咖啡馆",
    "Café du Midi": "正午咖啡馆",
    "Café Lamartine": "拉马丁咖啡馆",
    "Café des Amis": "朋友咖啡馆",
    "Café de la Lune": "月亮咖啡馆",
    "Café du Rhône": "罗讷河咖啡馆",
    "Café des Lanternes": "灯笼咖啡馆",
    "Café du Billard": "台球咖啡馆",
    "Galerie des Iris": "鸢尾花画廊",
    "Galerie des Tournesols": "向日葵画廊",
    "Galerie des Amandiers": "杏树画廊",
    "Galerie des Oliviers": "橄榄树画廊",
    "Galerie des Cyprès": "丝柏画廊",
    "Galerie du Semeur": "播种者画廊",
    "Galerie des Blés": "麦田画廊",
    "Galerie des Vergers": "果园画廊",
    "Galerie de l’Arlésienne": "阿尔勒女子画廊",
    "Galerie du Zouave": "祖阿夫兵画廊",
    "Galerie du Pont": "桥畔画廊",
    "Place du Forum": "论坛广场",
    "Place Lamartine": "拉马丁广场",
    "Place de la République": "共和国广场",
    "Place des Lices": "比武广场",
    "Place du Marché": "集市广场",
    "Place aux Herbes": "草药广场",
    "Place de la Fontaine": "喷泉广场",
    "Place Voltaire": "伏尔泰广场",
    "Place des Platanes": "悬铃木广场",
    "Place du Midi": "正午广场",
    "Place des Étoiles": "星辰广场",
    "Place du Puits": "水井广场",
    "The Steeple": "钟楼",
    "Le Café de Nuit": "夜间咖啡馆",
    "The Painter’s Knoll": "画家山丘",
    "Highlights": "亮点",
    "Click to stop hearing this rider": "点击即可屏蔽这位骑手",
    "the postman": "邮递员",
    "the waiter": "服务员",
    "the café keeper": "咖啡馆老板",
    "the painter": "画家",
    "a soldier": "士兵",
    "a gentleman": "绅士",
    "a lady": "女士",
    "a lady of Arles": "阿尔勒女子",
    "a workman": "工人",
    "the lamplighter": "点灯人",
    "the fiddler": "提琴手",
    "a market seller": "摊贩",
    "They did not seem to hear you.": "对方好像没有听见。",
    "Wheatfield with Crows": "《麦田群鸦》",
    "Fly with the Crows": "与群鸦同飞",
    "His crows get up off the canvas and come down the wind at you. Hold": "画上的乌鸦已腾空，正顺风向你飞来。按住",
    "Starry Night Over the Rhône": "《罗讷河上的星夜》",
    "Ride the Reflections": "踏过倒影",
    "leaps a gap — hold it for a long one — or across to the next streak,": "可以越过缺口，长按能跳得更远，或跳到下一条光带上。",
    "pedals hard. The orbs know the way over to the town.": "用力踩踏；沿着星光球就能抵达小镇。",
    "Road with Cypress and Star": "《有丝柏和星星的道路》",
    "The Night Road": "夜间小路",
    "Up his road past the great cypress, out round the wheat, and back to where he stood.": "沿小路经过高大的丝柏，绕过麦田，再回到画家站过的地方。",
    "pedals hard,": "用力踩踏，",
    "leaps. Everyone else on the road is coming the other way: go round them.": "跳跃。路上的人都迎面而来，小心绕过他们。",
    "Café Terrace at Night": "《夜间露天咖啡座》",
    "A Table on the Terrace": "露台上的座位",
    "Take a seat": "请坐",
    "A table on the café’s terrace and a glass of wine. Drag to look about, and": "在咖啡馆露台坐下，喝一杯酒。拖动画面环顾四周，按",
    "raises your glass.": "即可举杯。",
    "A table on the café’s terrace and a glass of wine. Drag to look about, and Santé raises your glass.": "在咖啡馆露台坐下，喝一杯酒。拖动画面环顾四周，点按“干杯”即可举杯。",
    "could not load": "加载失败",
    "gallery · four canvases to step into": "画廊 · 挑一幅画走进去",
    "Paintings within the painting — ride into one": "画中有画，骑车进入其中一幅",
    "Vincent van Gogh,": "文森特·梵高，",
    "Your best here:": "你的最佳成绩：",
    "Opening…": "正在打开……",
    "Play": "开始",
    "A new best — it was": "新纪录！原纪录为",
    "Your first score here": "这是你在这里的首个成绩",
    "orbs go back to the town with you": "个星光球将随你返回小镇",
    "That painting would not open — try it again": "画作未能打开，请重试",
    "This painting needs WebGL 2 — your browser could not start it.": "此画作需要 WebGL 2，当前浏览器无法启动。",
    "The canvas could not be loaded. Check your connection and reload.": "画作加载失败。请检查网络并重新载入。",
    "rider knocked": "骑手敲门",
    "loose — grab them back!": "- 抓住他们回来!",
    "You knocked": "你敲门了",
    "loose from": "打开",
    "rider — grab them!": "骑手——抓住他们!",
    "That line was not passed on": "消息未送达",
    "The other riders cannot be reached just now": "暂时无法联系其他骑手",
    "You will not hear that rider again this ride": "本次骑行将屏蔽这位骑手",
    "talk to": "交谈：",
    "Sound is off — press M to hear the townsfolk": "声音已关闭，按 M 聆听镇民对话",
    "A red": "红色",
    "An orange": "橙色",
    "A yellow": "黄色",
    "A green": "绿色",
    "A teal": "青色",
    "A blue": "蓝色",
    "A violet": "紫色",
    "A pink": "粉色",
    "the steeple of the Starry Night": "星夜钟楼",
    "the steeple of": "钟楼：",
    "delivered to": "送达至",
    "Wings! Hold SPACE to fly": "长出翅膀了！按住空格飞行",
    "Controller — A leap (×3 fly) · RT pedal · LT brake · X tricks · B walk · Y theater": "手柄：A 跳跃（连按三次起飞）· RT 踩踏 · LT 刹车 · X 特技 · B 步行 · Y 观景",
    "On foot — the same button to ride again": "步行中，再按一次即可骑车",
    "On foot — E runs · leap at a wall and hold W to climb it · F to ride again": "步行中：E 奔跑；贴墙跳跃并按住 W 攀爬；F 重新骑车",
    "Theater mode — tap the moon to bring the game back": "观景模式：点按月亮可返回游戏",
    "Theater mode — T to bring the game back": "观景模式：按 T 返回游戏",
    "— follow the orbs": "— 跟随星光球",
    "A stray star from the rooftops +50": "从屋顶拾到一颗星星，+50",
    "— all three prisms +400": "——所有三棱镜+400",
    "A prism +": "棱镜+",
    "— found +150": "发现 +150",
    "The Night Café": "夜总会",
    "The nave": "地狱",
    "The Gallery": "美术馆",
    "— interior course unlocked": "- 内部航线解锁",
    "cleared +300": "清除 +300",
    "Next:": "下一个:",
    "— carry your orbs there": "- 把你的球体抬过去",
    "— bailed": "- 保释",
    "Bailed": "保龄球",
    "rider in the painting": "名骑手在画中",
    "riders in the painting": "名骑手在画中",
    "top score": "最高分数",
    "rider has": "骑手有",
    "riders have": "骑手有",
    "stepped into the painting": "踩进画中",
    "orbs from": "圆形来自",
    "— carry them to a steeple": "把它们抬到山坡上",
    "scan paint: the town's paint has changed (": "扫描油漆:该镇的油漆已经改变(",
    "Across the Rhône": "横渡罗讷河",
    "Across the Rhône!": "穿过罗讷河!",
    "The river has the bicycle": "河里有自行车",
    "Keep to the light — Leap over the dark water": "保持光芒——跳过暗水",
    "Keep to the light — SPACE leaps the dark water": "保持光芒——太空飞跃暗水.",
    "This streak gives out ahead — leap across to the next": "这场战役将展现出前程 飞跃到下一个",
    "m to the town": "m到镇上",
    "The river has him": "河边有他",
    "m out from the bank": "从银行出来",
    "orbs ·": "orbs —— ( 圆柱形)",
    "m of water —": "水量(m) -",
    "for speed": "为速度",
    "of 3 lives kept —": "3条生命被保存下来，",
    "Santé!": "桑特! 桑特! 桑特! 桑特! 桑特!",
    "À la vôtre!": "~ 万岁! ~",
    "To the stars.": "向诸星宿.",
    "To Theo.": "为帝曰.",
    "To the yellow house.": "至黄屋.",
    "Bonsoir, bonsoir.": "顿 顿 顿 顿",
    "To the night, which is more alive than the day.": "至夜，更生于昼.",
    "Santé": "桑特语Name",
    "your glass": "你的杯子，我给你的杯子",
    "empty — the waiter is on his way over": "空的——服务员正在过来的路上",
    "your glass · the": "你的杯子... ...那个...",
    "bubble mine": "泡泡矿泉水",
    "Place du Forum, Arles · September 1888": "1888年9月 ·阿列斯，论坛所在地",
    "Empty! The waiter will be over in a moment": "空的，服务员马上就到",
    "Drag to look about · Santé raises your glass": "拖着看 桑特举起你的杯子",
    "Drag to look about · SPACE raises your glass": "拖曳以查看 ^ 太空升起您的玻璃",
    "Stay as long as you like": "随你便，随你便",
    "The glass is empty — the waiter will be over": "玻璃是空的——侍者会结束的",
    "The waiter fills your glass": "服务员给你倒杯子",
    "The crows are up — keep under them": "乌鸦起来了 继续躲在它们下面",
    "Hold to climb — let go to sink": "坚持攀登——放手下沉.",
    "Hold SPACE to climb — let go to sink": "保持太空攀登——放手沉下去",
    "Down among the wheat": "在小麦中落下",
    "m flown": "飞行时数",
    "orbs gathered": "集合的星团",
    "Starry Nightrider": "星夜骑行",
    "after Vincent van Gogh ·": "取材自文森特·梵高的",
    "The Starry Night": "《星月夜》",
    "Step into the painting": "进入画中",
    "Ride in VR": "使用 VR 骑行",
    "Local score": "本地得分",
    "Collect as many orbs as you can": "尽量收集星光球",
    "and carry them into the steeple.": "并将它们送往钟楼。",
    "delivered. Finished for the night?": "已送达。今晚就到这里吗？",
    "Finish Game": "结束游戏",
    "Continue riding": "继续骑行",
    "to finish": "结束游戏",
    "leap · tap ×3 to fly": "跳跃 · 连按三次起飞",
    "Leap": "跳跃",
    "Say something to the riders nearby (Enter)": "与附近的骑手交谈（回车）",
    "Theater mode: hide the game and just ride (T)": "观景模式：隐藏界面，自由骑行（T）",
    "Get off and walk, or back on the bicycle (F)": "下车步行或重新上车（F）",
    "Sound (M)": "声音（M）",
    "Back to the gallery (Esc)": "返回画廊（Esc）",
    "Say something to the riders nearby…": "和附近的骑手说句话……",
    "Leaderboard": "排行榜",
    "Your score": "你的得分",
    "Ride again": "再次骑行",
    "Close": "关闭",
    "Back to the town": "返回小镇",
    "Back to the town (Esc)": "返回小镇（Esc）",
    "Play again": "再玩一次",
    "已暂停 · Paused": "已暂停",
    "X 特技 / Trick · Y 剧场 / Theater · START 暂停 / Pause": "X 特技 · Y 观景 · START 暂停",
    "继续骑行 · Resume": "继续骑行",
    "mixing the paint…": "正在调配颜料……",
    "delivered": "已送达",
    "pedal": "踩踏",
    "trick": "特技",
    "talk": "交谈",
    "theater": "观景",
    "left": "向左",
    "brake": "刹车",
    "right": "向右",
    "walk": "步行",
    "chat": "聊天",
    "方向 / D-pad · A 跳跃 / Leap · B 上下车 / Mount": "方向键控制 · A 跳跃 · B 上下车",
    "Settings": "设置",
    "Start": "开始",
    "Local": "本地",
    "The Starry Night, 1889": "《星月夜》，1889 年",
    "Bonsoir! What a sky we have tonight.": "晚上好！今晚的星空多美啊。",
    "Well now, a bicycle at this hour!": "瞧，这么晚了还有人骑车！",
    "Good evening. You are not from our street, I think?": "晚上好。你不是住在这条街上的吧？",
    "Oh! You are all lit up like a lantern.": "哎呀，你亮得像盏灯笼！",
    "Mind the corner, it is darker than it looks.": "拐角处小心，比看起来还要暗。",
    "In a hurry, or only showing off?": "赶时间，还是想露一手？",
    "Come by the fountain if you are thirsty.": "渴了就去喷泉旁坐坐。",
    "My mother rode like that once. Bonsoir, traveller.": "我母亲也曾这样骑车。晚上好，旅行者。",
    "The whole town is out tonight, and now you!": "今晚全镇的人都出来了，你也来了！",
    "Listen. You can almost hear the stars turning.": "听，仿佛能听到星星转动的声音。",
    "Mon Dieu, you gave me a start!": "天哪，你可吓了我一跳！",
    "Rest your legs a moment, if you like.": "愿意的话，停下来歇歇脚吧。",
    "Good evening to you, cyclist!": "骑车的朋友，晚上好！",
    "The church is north, the café is west, and I am going home.": "教堂在北边，咖啡馆在西边，而我要回家了。",
    "Sunflowers in your satchel? At night?": "包里装着向日葵？大晚上的？",
    "Bonsoir. What is it you are collecting?": "晚上好。你在收集什么？",
    "You look as if you have ridden a long way.": "看你这样，应该骑了很远吧。",
    "Lovely evening for it, is it not?": "这么美好的夜晚，正适合骑车，不是吗？",
    "Careful, the cobbles here have opinions.": "小心，这里的石板路可有自己的脾气。",
    "If you are lost, just ask. Everyone does.": "迷路就问路，大家都这么做。",
    "Oh! I did not hear you coming.": "哎呀！我没听见你过来。",
    "Prettiest town in Provence, and you may quote me.": "这可是普罗旺斯最美的小镇，你尽可以这么说。",
    "The lamps were only just lit. You are right on time.": "路灯刚亮，你来得正好。",
    "Slow down, you will blow my hat off!": "慢一点，我的帽子都要被风吹跑了！",
    "Oh, hello! Is that a real bicycle?": "你好！这真的是一辆自行车吗？",
    "You are glowing! Did you know you are glowing?": "你在发光！你知道自己在发光吗？",
    "Bonsoir, bonsoir! Isn’t it a perfect night?": "晚上好，晚上好！多么完美的夜晚！",
    "Where do all those little lights go, in the end?": "那些小小的亮光最后都去哪儿了？",
    "Race you to the corner! No, no, I am joking.": "比比谁先到拐角？哈哈，我开玩笑的。",
    "I love it when the riders come through.": "我最喜欢骑手从这里经过。",
    "Between us, the best stars are up on the roofs.": "悄悄告诉你，最美的星星都在屋顶上。",
    "Hello there! Mind the cat by the doorstep.": "你好！小心门阶旁的猫。",
    "Tiens! A visitor, and such a hat!": "哟，有客人来了！好别致的帽子！",
    "I could look at that sky until morning.": "我能望着这片天空直到天亮。",
    "You ring no bell? How are we to know you are coming?": "不打铃吗？那我们怎么知道你来了？",
    "Good evening! Stay as long as you please.": "晚上好！想待多久都行。",
    "Another one on wheels. The town is overrun.": "又来一个骑车的。镇上到处都是。",
    "Bonsoir. Try not to run anyone over, hm?": "晚上好。可别撞到谁，好吗？",
    "Nice hat. Did you win it at the fair?": "帽子不错，是在集市上赢的吗？",
    "You lot never walk anywhere, do you?": "你们这些人是不是去哪儿都不走路？",
    "So, what does one do with a satchel full of stars?": "挎包装满了星星，到底能拿来做什么？",
    "Ah, go on then, good evening to you.": "去吧，去吧，祝你度过美好的夜晚。",
    "Some of us have to carry our shopping, you know.": "你知道，我们有些人还得自己拎东西回家。",
    "Do a trick! Go on, I saw the last one.": "再表演个特技吧！刚才的我可是看见了。",
    "Evening! You have picked a good night to be lost.": "晚上好！你可挑了个适合迷路的好夜晚。",
    "They say the café keeper never sleeps. I believe it.": "听说咖啡馆老板从不睡觉，我还真信。",
    "Oh, it is you again. Or one just like you.": "哦，又是你。或者是个跟你一模一样的人。",
    "Watch the step there. And bonsoir.": "小心那一级台阶。晚上好。",
    "Good evening, my friend. A fine night to be abroad.": "朋友，晚上好。今晚真适合在外面走走。",
    "You know, I have never seen the stars so low.": "你知道，我从没见过星星离地这么近。",
    "A bicycle! In my day we had mules.": "自行车！我们那时候骑的可是骡子。",
    "If it is the steeple you want, follow the lights.": "想去钟楼的话，沿着灯光走。",
    "Steady now. The street will still be here tomorrow.": "别急嘛，明天这条街又不会跑。",
    "Tell me, does that contraption ever tire?": "告诉我，你这玩意儿从来不累吗？",
    "Bonsoir, monsieur le cycliste.": "骑车先生，晚上好。",
    "Ah, to have young legs on a night like this.": "这样的夜晚，真想再有一双年轻的腿啊。",
    "Mind the archways. They are lower than a man thinks.": "当心拱门，比你以为的要低。",
    "There now, that is a proper lantern on your handlebars.": "这才像话，你车把上的灯真不错。",
    "They say this town was painted before it was built.": "据说这座镇子先被画出来，后来才建起来。",
    "Stop and breathe. The night is not going anywhere.": "停下来喘口气，夜晚又不会跑。",
    "Evening. Keep to the middle of the road.": "晚上好。沿路中央走。",
    "Fifty years here and I still look up.": "我在这里住了五十年，还是忍不住抬头看。",
    "You will want the church, I expect. North of here.": "你是要去教堂吧？在北边。",
    "In my time, stars stayed where they were put.": "我年轻时，星星可不会到处乱跑。",
    "Good evening to you, young one.": "年轻人，晚上好。",
    "That is a great deal of light for one small satchel.": "这么小的包，居然装得下那么多光。",
    "Hm. The wind has changed. Smell the wheat?": "风向变了。闻到小麦的香味了吗？",
    "These old knees could not pedal to the corner.": "靠我这双老膝盖，怕是连拐角都骑不到。",
    "Take your time on the hill, there is no prize for haste.": "上坡慢慢来，赶得快也没奖。",
    "Do not mind me. I am only watching the sky.": "别管我，我只是看看天。",
    "Well, well. A rider who slows down to say hello.": "哎呀，一位肯慢下来问好的骑手。",
    "My wife loved a night like this one.": "我太太生前最喜欢这样的夜晚。",
    "Evening! Good night for a ride, eh?": "晚上好！今晚真适合骑车，是吧？",
    "Look at you, lit up like the fair!": "瞧你这亮堂劲儿，跟赶集似的！",
    "Bonsoir. Need pointing anywhere?": "晚上好。需要我指路吗？",
    "Careful, friend, that corner has caught better riders than you.": "朋友，当心拐角，老手也会在那里摔跟头。",
    "What do they pay you for all that starlight?": "你收集这么多星光，他们给你多少报酬？",
    "If you get thirsty, the night café is always open.": "口渴的话，夜间咖啡馆一直开着。",
    "Bet you cannot get up on the roofs with that thing.": "我赌你骑着它爬不上屋顶。",
    "No rush, no rush. Nobody here is in a hurry.": "不急，不急。镇上的人都不赶时间。",
    "Now that is a fine machine.": "真是辆好车。",
    "Say hello to the painter if you go up the knoll!": "要是去了小山丘，替我向画家问声好！",
    "You missed one. Back there, by the lamp.": "你漏了一个。就在后面路灯旁。",
    "Good to see a new face. Bonsoir!": "见到新面孔真好，晚上好！",
    "Good evening. Quiet night, apart from the sky.": "晚上好。除了天上，一切都很平静。",
    "Bonsoir. You are welcome here.": "晚上好，欢迎你来到这里。",
    "I wonder who hung all these lights along the road.": "不知道是谁在这条路上挂了这么多灯。",
    "A hat like that and no moustache? Shame.": "戴着这样的帽子却没留胡子？可惜了。",
    "The square is just ahead, if you want company.": "前面就是广场，想找人聊天可以去那儿。",
    "Hear that? The fiddler is at it again.": "听见了吗？小提琴手又开始拉琴了。",
    "Ride safe. The lanes narrow past the olive trees.": "路上小心，经过橄榄树后巷子就变窄了。",
    "You carry that glow all the way to the church?": "你要把那些亮光一路带到教堂去吗？",
    "My dog thinks you are a comet.": "我的狗还以为你是颗彗星。",
    "Fine evening. Fine evening indeed.": "好个夜晚，真是好个夜晚。",
    "Do not let me keep you. But do come back.": "我不耽误你了。改天一定再来。",
    "Ah, a rider. The night is complete.": "啊，一位骑手。今晚总算圆满了。",
    "Look, look at that sky! The stars are never still, you see.": "快看那片天空！星星一刻都没停下来。",
    "The night is more alive, and more richly coloured, than the day. I am sure of it.": "夜晚比白天更有生气，色彩也更丰富。我确信。",
    "Ah, bonsoir. Forgive the paint, I have been at this since dusk.": "啊，晚上好。别介意我这一身颜料，我从黄昏就开始画了。",
    "The cypresses! Nobody has painted them as I see them. Black flames, reaching up.": "那些丝柏！没人画出过我眼中的它们，像黑色火焰直冲天空。",
    "I must write to my brother Theo about this blue. He will not believe it.": "我一定得写信告诉弟弟提奥，这蓝色有多美。他不会相信的。",
    "They think me mad in the town. Perhaps. But listen, how the yellow sings!": "镇上的人说我疯了。也许吧。可你听，这黄色在歌唱！",
    "When I need something greater than myself, I go out at night and paint the stars.": "当我需要遇见比自己更伟大的事物，就在夜里出去画星星。",
    "Cobalt, ultramarine, and a little citron for the moon. There! Do you see it?": "钴蓝、群青，再给月亮添一点柠檬黄。看！你看见了吗？",
    "Stay a moment. One must look a long while before the sky gives itself up.": "再待一会儿吧。只有久久凝视，天空才肯展露自己。",
    "I dream my painting first, you know. And then I paint my dream.": "你知道，我先梦见我要画的画，再把梦画出来。",
    "Nobody buys them. No matter. The work is the thing.": "没人买也无妨，画下去才是要紧事。",
    "You ride through it just as I paint it, all swirl and hurry. Good. Good!": "你就这样从我画的旋涡和疾风里骑过去。好，真好！",
    "Galerie des Moissons": "丰收画廊"
  },
  patterns: [
    [/^(\d+) delivered$/, '已送达 $1 个'],
    [/^(\d+) riders? in the painting$/, '$1 名骑手在画中'],
    [/^↑ The Steeple$/, '↑ 钟楼'],
    [/^(\d+) orbs?$/, '$1 个星光球'],
    [/^(\d+) m to the town$/, '距离小镇 $1 米'],
  ],
});
