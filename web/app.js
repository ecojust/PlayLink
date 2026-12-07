import { createInput } from "./input.js";
const $ = (s) => document.querySelector(s);
const icons = {
  gamepad:
    '<path d="M7 7h10c3 0 5 9 3 10-2 2-4-2-5-2H9c-1 0-3 4-5 2C2 16 4 7 7 7Z"/><path d="M7 9v5m-2-2.5h4m7-1h.01m2 2h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  left: '<path d="m14 5-7 7 7 7"/>',
  right: '<path d="m10 5 7 7-7 7"/>',
  play: '<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
  heart:
    '<path d="M20.5 5.5a5 5 0 0 0-7 0L12 7l-1.5-1.5a5 5 0 0 0-7 7L12 21l8.5-8.5a5 5 0 0 0 0-7Z"/>',
  library:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  history: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6m3-4v6l4 2"/>',
  settings:
    '<path d="m10 3-1 3-3 1-2 2 1 3-1 3 2 2 3 1 1 3h4l1-3 3-1 2-2-1-3 1-3-2-2-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  fullscreen: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
};
const svg = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.gamepad}</svg>`;
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.innerHTML = svg(el.dataset.icon);
});
const state = {
  games: [],
  groups: [],
  visible: [],
  category: "all",
  view: "all",
  query: "",
  selected: null,
  pads: [],
  modal: null,
  playing: null,
  returnFocus: null,
};
const labels = {
  racing: "竞速与体育",
  action: "动作与探索",
  flight: "飞行模拟",
  arcade: "街机与平台",
  strategy: "策略与卡牌",
  puzzle: "解谜与益智",
};
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function readList(key) {
  const v = read(key, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
}
const favorites = new Set(readList("playlink.web.favorites"));
let recent = readList("playlink.web.recent");
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast("浏览器无法保存数据，本次使用仍然有效");
    return false;
  }
}
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("#toast").classList.remove("visible"), 2600);
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function focus(node) {
  if (!node) return;
  node.focus({ preventScroll: true });
  node.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: "instant",
  });
}
const currentGame = () => state.games.find((g) => g.id === state.selected);
function focusCard() {
  focus(
    [...$("#game-rail").children].find(
      (c) => c.dataset.id === state.selected,
    ) || $("#empty-action"),
  );
}
function select(id) {
  state.selected = id;
  $("#game-rail")
    .querySelectorAll(".game-card")
    .forEach((c) => {
      c.classList.toggle("selected", c.dataset.id === id);
      c.setAttribute("aria-current", String(c.dataset.id === id));
    });
  const game = currentGame();
  $("#game-detail").hidden = !game;
  if (!game) return;
  $("#detail-category").textContent = labels[game.category] || game.category;
  $("#detail-title").textContent = game.zh;
  $("#detail-author").textContent =
    `${game.en !== game.zh ? game.en + "  ·  " : ""}作者：${game.author}`;
  $("#favorite").setAttribute("aria-pressed", String(favorites.has(id)));
  $("#favorite").setAttribute(
    "aria-label",
    favorites.has(id) ? "取消收藏游戏" : "收藏游戏",
  );
}
function renderCategories() {
  const nav = $("#categories");
  nav.replaceChildren();
  for (const group of [{ id: "all", zh: "为你精选" }, ...state.groups]) {
    const b = el("button", labels[group.id] || group.zh, "category");
    b.dataset.category = group.id;
    b.dataset.nav = "categories";
    b.onclick = () => {
      state.category = group.id;
      render();
    };
    nav.append(b);
  }
}
function render() {
  let games = state.games.filter(
    (g) => state.category === "all" || g.category === state.category,
  );
  if (state.view === "favorites")
    games = games.filter((g) => favorites.has(g.id));
  if (state.view === "recent")
    games = recent.map((id) => games.find((g) => g.id === id)).filter(Boolean);
  if (state.query)
    games = games.filter((g) =>
      `${g.zh} ${g.en} ${g.author}`
        .toLocaleLowerCase()
        .includes(state.query.toLocaleLowerCase()),
    );
  state.visible = games;
  if (!games.some((g) => g.id === state.selected))
    state.selected = games[0]?.id ?? null;
  const rail = $("#game-rail");
  rail.replaceChildren();
  games.forEach((game, index) => {
    const card = el("button", undefined, "game-card");
    card.dataset.nav = "games";
    card.dataset.id = game.id;
    card.setAttribute(
      "aria-label",
      `${game.zh}，作者 ${game.author}，开始游戏`,
    );
    const cover = el("span", undefined, "cover"),
      img = new Image();
    img.alt = "";
    img.src = game.cover;
    img.loading = index < 6 ? "eager" : "lazy";
    img.onerror = () => {
      cover.classList.add("fallback-cover");
      img.remove();
      cover.insertAdjacentHTML("afterbegin", svg("gamepad"));
      cover.append(el("span", game.zh));
    };
    cover.append(
      img,
      el("span", String(index + 1).padStart(2, "0"), "card-number"),
    );
    if (favorites.has(game.id)) {
      const badge = el("span", undefined, "card-heart");
      badge.innerHTML = svg("heart");
      cover.append(badge);
    }
    card.append(cover, el("span", game.zh, "card-title"));
    card.onfocus = () => select(game.id);
    card.onclick = () => {
      select(game.id);
      launch(game);
    };
    rail.append(card);
  });
  $("#categories")
    .querySelectorAll("button")
    .forEach((b) => {
      const a = b.dataset.category === state.category;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
  document.querySelectorAll("[data-view]").forEach((b) => {
    const a = b.dataset.view === state.view;
    b.classList.toggle("active", a);
    b.setAttribute("aria-pressed", String(a));
  });
  $("#collection-title").textContent = state.query
    ? `搜索：${state.query}`
    : { all: "全部游戏", recent: "最近游玩", favorites: "我的收藏" }[
        state.view
      ];
  $("#game-count").textContent = `${games.length} 款游戏 · 即点即玩`;
  rail.hidden = !games.length;
  $("#empty-state").hidden = Boolean(games.length);
  if (!games.length) {
    $("#empty-title").textContent = state.query
      ? "还没有找到这场冒险"
      : state.view === "favorites"
        ? "把喜欢的游戏留在这里"
        : state.view === "recent"
          ? "你的冒险，从第一款游戏开始"
          : "这个分类暂无游戏";
    $("#empty-detail").textContent =
      state.view === "favorites" && !state.query
        ? "选择游戏后点击爱心，下次就能快速找到。"
        : "试试其他分类，或返回全部游戏。";
    $("#empty-action").textContent = "查看全部游戏";
    $("#empty-action").onclick = resetLibrary;
  }
  $("#rail-prev").disabled = games.length < 2;
  $("#rail-next").disabled = games.length < 2;
  select(state.selected);
}
function resetLibrary() {
  state.view = "all";
  state.category = "all";
  state.query = "";
  render();
  focusCard();
}
function moveCard(delta) {
  const index = state.visible.findIndex((g) => g.id === state.selected),
    next =
      state.visible[
        Math.max(0, Math.min(state.visible.length - 1, index + delta))
      ];
  if (next) {
    select(next.id);
    focusCard();
  }
}
$("#favorite").onclick = () => {
  const g = currentGame();
  if (!g) return;
  if (favorites.has(g.id)) favorites.delete(g.id);
  else favorites.add(g.id);
  save("playlink.web.favorites", [...favorites]);
  toast(favorites.has(g.id) ? `已收藏 ${g.zh}` : "已取消收藏");
  render();
  if (!state.selected) focus($("#empty-action"));
};
$("#play").onclick = () => launch(currentGame());
$("#rail-prev").onclick = () => moveCard(-1);
$("#rail-next").onclick = () => moveCard(1);
document.querySelectorAll("[data-view]").forEach((b) => {
  b.onclick = () => {
    state.view = b.dataset.view;
    state.query = "";
    state.category = "all";
    render();
    focusCard();
  };
});
async function loadCatalog() {
  $("#game-count").textContent = "正在加载游戏库…";
  $("#empty-action").disabled = true;
  try {
    const response = await fetch("./catalog.json");
    if (!response.ok) throw Error("catalog");
    const data = await response.json();
    if (!Array.isArray(data.games) || !Array.isArray(data.groups))
      throw Error("catalog");
    state.games = data.games.filter(
      (g) =>
        g.id &&
        g.zh &&
        g.url &&
        g.cover &&
        [g.url, g.cover].every((value) => {
          try {
            const u = new URL(value, location.href);
            return (
              ["http:", "https:"].includes(u.protocol) &&
              (u.origin === location.origin ||
                (u.origin === "https://ecojust.github.io" &&
                  u.pathname.startsWith("/PlayLink/games/")))
            );
          } catch {
            return false;
          }
        }),
    );
    state.groups = data.groups;
    renderCategories();
    render();
  } catch {
    $("#game-count").textContent = "游戏库加载失败";
    $("#game-rail").hidden = true;
    $("#game-detail").hidden = true;
    $("#empty-state").hidden = false;
    $("#empty-title").textContent = "暂时无法连接游戏库";
    $("#empty-detail").textContent = "请检查网络后重试。";
    $("#empty-action").textContent = "重新加载";
    $("#empty-action").onclick = loadCatalog;
  } finally {
    $("#empty-action").disabled = false;
  }
}
function openModal(kind, title) {
  if (state.playing) return;
  state.returnFocus = document.activeElement;
  state.modal = kind;
  $("#modal-title").textContent = title;
  $("#modal-body").replaceChildren();
  $("#modal").showModal();
}
function closeModal() {
  $("#modal").close();
  state.modal = null;
  focus(
    state.returnFocus?.isConnected
      ? state.returnFocus
      : $("#controller-button"),
  );
}
$("#modal-close").onclick = closeModal;
$("#modal").addEventListener("cancel", (e) => {
  e.preventDefault();
  closeModal();
});
$("#modal").addEventListener("click", (e) => {
  if (e.target === $("#modal")) {
    const r = $("#modal").getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeModal();
  }
});
function button(text, fn, primary = false) {
  const b = el("button", text, primary ? "primary-button" : "secondary-button");
  b.onclick = fn;
  return b;
}
function search() {
  openModal("search", "寻找下一场冒险");
  const form = el("form"),
    label = el("label", "游戏名称或作者", "modal-label");
  label.htmlFor = "search-input";
  const input = el("input", undefined, "search-input");
  input.id = "search-input";
  input.type = "search";
  input.placeholder = "试试「霓虹飞车」";
  input.value = state.query;
  input.maxLength = 80;
  const actions = el("div", undefined, "modal-actions"),
    clear = button("清除筛选", () => {
      closeModal();
      resetLibrary();
    });
  clear.type = "button";
  const submit = button("搜索游戏", () => {}, true);
  submit.type = "submit";
  actions.append(clear, submit);
  form.append(
    label,
    input,
    el("p", "也可以用 L / R 肩键切换分类，发现更多游戏。", "modal-copy"),
    actions,
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    state.query = input.value.trim();
    state.category = "all";
    state.view = "all";
    closeModal();
    render();
    focusCard();
  };
  $("#modal-body").append(form);
  focus(input);
}
$("#search-button").onclick = search;
window.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !state.modal &&
    !state.playing &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
    search();
  }
});
function controllerContent() {
  const body = $("#modal-body");
  body.replaceChildren();
  body.append(
    el(
      "p",
      "通过蓝牙或 USB 将手柄连接到设备，然后按一下任意按键。浏览器识别后，就能用手柄逛游戏库。",
      "modal-copy",
    ),
  );
  if (state.pads.length)
    state.pads.forEach((pad, i) => {
      const card = el("div", undefined, "controller-card");
      card.append(
        el("strong", `玩家 ${i + 1} · ${pad.id}`),
        el(
          "small",
          pad.mapping === "standard"
            ? "已连接 · 标准手柄"
            : "已连接 · 非标准映射，建议使用标准模式",
        ),
      );
      body.append(card);
    });
  else {
    const card = el("div", undefined, "controller-card");
    card.append(
      el("strong", "等待手柄连接"),
      el(
        "small",
        window.isSecureContext && navigator.getGamepads
          ? "连接后按一下手柄按键"
          : "请使用 HTTPS 或 localhost，并使用支持 Gamepad API 的浏览器",
      ),
    );
    body.append(card);
  }
  const guide = el("div", undefined, "controls-guide");
  [
    ["十字键 / 左摇杆", "选择游戏"],
    ["A（下方按键）", "确认 / 开始"],
    ["B（右侧按键）", "返回"],
    ["L / R", "切换分类"],
    ["Home / Select + Start", "退出游戏回到主页"],
    ["方向键 / Enter / Esc", "键盘操作"],
  ].forEach(([key, text]) => {
    const row = el("div");
    row.append(el("kbd", key), el("span", text));
    guide.append(row);
  });
  body.append(
    guide,
    button(
      "调整摇杆灵敏度",
      () => {
        closeModal();
        settings();
      },
      true,
    ),
  );
}
function controllers() {
  openModal("controllers", "连接，随时开玩");
  controllerContent();
  focus($("#modal-close"));
}
$("#connection").onclick = controllers;
$("#controller-button").onclick = controllers;
function readSensitivity() {
  const s = read("playlink.stick-sensitivity.v1", {}),
    valid = (v) =>
      typeof v === "number" && Number.isFinite(v)
        ? Math.max(0.25, Math.min(2, v))
        : 1;
  return { move: valid(s?.move), aim: valid(s?.aim) };
}
let sessionSensitivity = readSensitivity();
function settings() {
  openModal("settings", "把手感调成你的习惯");
  const body = $("#modal-body"),
    values = { ...sessionSensitivity },
    outputs = {};
  body.append(
    el(
      "p",
      "仅影响支持 PlayLink SDK 的游戏摇杆，下次开始游戏时生效。主页选择和键鼠操作保持不变。",
      "modal-copy",
    ),
  );
  for (const [name, label] of [
    ["move", "左摇杆 · 移动"],
    ["aim", "右摇杆 · 瞄准"],
  ]) {
    const row = el("div", undefined, "setting-row");
    row.append(el("span", label));
    const stepper = el("div", undefined, "stepper"),
      output = el("output", `${Math.round(values[name] * 100)}%`);
    output.id = `sensitivity-${name}`;
    output.setAttribute("aria-live", "polite");
    outputs[name] = output;
    const adjust = (amount) => {
      values[name] =
        Math.round(Math.max(0.25, Math.min(2, values[name] + amount)) * 100) /
        100;
      output.textContent = `${Math.round(values[name] * 100)}%`;
    };
    const minus = button("−", () => adjust(-0.05)),
      plus = button("+", () => adjust(0.05));
    minus.setAttribute("aria-label", `降低${label}灵敏度`);
    plus.setAttribute("aria-label", `提高${label}灵敏度`);
    stepper.append(minus, output, plus);
    row.append(stepper);
    body.append(row);
  }
  const actions = el("div", undefined, "modal-actions");
  actions.append(
    button("恢复默认", () => {
      values.move = values.aim = 1;
      Object.values(outputs).forEach((o) => (o.textContent = "100%"));
    }),
    button("取消", closeModal),
    button(
      "保存设置",
      () => {
        const persisted = save("playlink.stick-sensitivity.v1", values);
        sessionSensitivity = { ...values };
        closeModal();
        if (persisted) toast("设置已保存，下次开始游戏生效");
      },
      true,
    ),
  );
  body.append(actions);
  const display = el("div", undefined, "setting-separator");
  display.append(
    button(
      document.fullscreenElement ? "退出全屏" : "进入全屏",
      toggleFullscreen,
    ),
  );
  body.append(display);
  focus(body.querySelector("button"));
}
$("#settings-button").onclick = settings;
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("当前浏览器暂不支持全屏，请使用浏览器的全屏功能");
  }
}
// The homepage owns the frame lifecycle; the child owns in-game input.
let gameSession = null;
const bridgeURL = new URL("./frame-bridge.js", import.meta.url).href;
function launch(game) {
  if (!game || state.playing) return;
  const url = new URL(game.url, location.href);
  if (url.origin !== location.origin) {
    toast("请通过同源游戏站打开游戏，以使用子页面手柄通信");
    return;
  }
  state.playing = game;
  const frame = document.createElement("iframe");
  frame.id = "game-frame";
  frame.title = game.zh;
  frame.allow = "autoplay; fullscreen; gamepad";
  frame.allowFullscreen = true;
  const session = (gameSession = {
    id: Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
      n.toString(16),
    ).join("-"),
    frame,
    origin: url.origin,
    ready: false,
    scrollLeft: $("#game-rail").scrollLeft,
  });
  recent = [game.id, ...recent.filter((id) => id !== game.id)].slice(0, 30);
  save("playlink.web.recent", recent);
  for (const [name, value] of [
    ["playlinkMoveSensitivity", sessionSensitivity.move],
    ["playlinkAimSensitivity", sessionSensitivity.aim],
  ])
    if (value !== 1) url.searchParams.set(name, String(value));
  $("#player").hidden = false;
  $(".shell").inert = true;
  document.body.classList.add("playing");
  $("#loading-game").hidden = false;
  $("#loading-game").textContent = "正在加载游戏…";
  frame.addEventListener("load", () => connectGame(session));
  frame.src = url.href;
  $("#player").append(frame);
  frame.focus();
  session.loadingTimer = setTimeout(() => {
    if (gameSession === session && !session.ready)
      $("#loading-game").textContent =
        "游戏仍在加载，请检查网络；可随时返回游戏库。";
  }, 15000);
}
function failGame(session) {
  if (gameSession !== session) return;
  exitGame();
  toast("游戏返回控制连接失败，已回到游戏库，请重新打开");
}
function connectGame(session) {
  if (gameSession !== session) return;
  clearTimeout(session.bridgeTimer);
  session.ready = false;
  try {
    const doc = session.frame.contentDocument;
    if (!doc || doc.location.origin !== session.origin) {
      failGame(session);
      return;
    }
    // External, same-origin script works with the games' script-src 'self' CSP.
    const script = doc.createElement("script");
    script.src = bridgeURL;
    script.dataset.session = session.id;
    script.dataset.parentOrigin = location.origin;
    script.onerror = () => failGame(session);
    session.bridgeTimer = setTimeout(() => failGame(session), 5000);
    (doc.head || doc.documentElement).append(script);
  } catch {
    failGame(session);
  }
}
function exitGame() {
  const session = gameSession;
  if (!session) return;
  gameSession = null;
  clearTimeout(session.loadingTimer);
  clearTimeout(session.bridgeTimer);
  session.frame.contentWindow?.postMessage(
    {
      type: "playlink:frame-stop",
      session: session.id,
    },
    session.origin,
  );
  // Removing the browsing context also stops the game's audio, timers and input.
  session.frame.remove();
  $("#player").hidden = true;
  $(".shell").inert = false;
  document.body.classList.remove("playing");
  state.playing = null;
  render();
  $("#game-rail").scrollLeft = session.scrollLeft;
  focusCard();
}
$("#exit-game").onclick = exitGame;
window.addEventListener("message", (event) => {
  const session = gameSession;
  if (
    !session ||
    event.source !== session.frame.contentWindow ||
    event.origin !== session.origin
  )
    return;
  const message = event.data;
  if (
    message?.type === "playlink:frame-ready" &&
    message.session === session.id
  ) {
    session.frame.contentWindow.postMessage(
      {
        type: "playlink:frame-init",
        session: session.id,
      },
      session.origin,
    );
    session.ready = true;
    clearTimeout(session.loadingTimer);
    clearTimeout(session.bridgeTimer);
    $("#loading-game").hidden = true;
  } else if (
    message?.type === "puretv:game-exit" &&
    (message.session === undefined || message.session === session.id)
  ) {
    // Retain the existing game SDK's source/origin-validated exit message.
    exitGame();
  }
});
// The parent keyboard shortcut is only for its floating return control.
// When the game owns focus, frame-bridge handles this and sends an exit message.
window.addEventListener("keydown", (event) => {
  if (state.playing && event.shiftKey && event.key === "Escape") {
    event.preventDefault();
    exitGame();
  }
});
function navigate(direction) {
  const active = document.activeElement;
  if (
    !state.modal &&
    active?.dataset.nav === "games" &&
    ["left", "right"].includes(direction)
  ) {
    moveCard(direction === "right" ? 1 : -1);
    return;
  }
  const root = state.modal ? $("#modal") : $("#home"),
    buttons = [...root.querySelectorAll("button:not(:disabled), input")].filter(
      (node) => node.getClientRects().length && !node.closest("[hidden]"),
    );
  if (!state.modal) buttons.push($("#connection"));
  if (!buttons.includes(active)) {
    if (state.modal) focus(buttons[0]);
    else focusCard();
    return;
  }
  const box = active.getBoundingClientRect(),
    origin = { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    horizontal = ["left", "right"].includes(direction),
    positive = ["right", "down"].includes(direction);
  const scored = buttons
    .filter((node) => node !== active)
    .map((node) => {
      const r = node.getBoundingClientRect(),
        dx = r.left + r.width / 2 - origin.x,
        dy = r.top + r.height / 2 - origin.y,
        forward = (horizontal ? dx : dy) * (positive ? 1 : -1),
        lateral = Math.abs(horizontal ? dy : dx);
      return {
        node,
        score:
          forward > 10 ? forward + lateral * (horizontal ? 5 : 2) : Infinity,
      };
    })
    .sort((a, b) => a.score - b.score);
  if (Number.isFinite(scored[0]?.score)) focus(scored[0].node);
}
function onAction(action) {
  if (state.playing) return;
  if (action === "home") {
    if (state.modal) closeModal();
    resetLibrary();
    return;
  }
  if (action === "back") {
    if (state.modal) closeModal();
    else resetLibrary();
    return;
  }
  if (action === "confirm") {
    const a = document.activeElement;
    if (a?.tagName === "BUTTON" || a?.tagName === "A") a.click();
    else if (state.modal === "search") $("#modal-body form").requestSubmit();
    else if (!state.modal) focusCard();
    return;
  }
  if (action === "previousTab" || action === "nextTab") {
    if (state.modal) return;
    const ids = ["all", ...state.groups.map((g) => g.id)],
      i = ids.indexOf(state.category);
    state.category =
      ids[(i + (action === "nextTab" ? 1 : -1) + ids.length) % ids.length];
    state.query = "";
    render();
    focusCard();
    return;
  }
  navigate(action);
}
const disposeInput = createInput({
  isEnabled: () => !state.playing,
  onAction,
  onMode(mode) {
    $("#input-mode").textContent =
      mode === "gamepad"
        ? "手柄操控中 · 好玩尽在掌握"
        : "键盘操控中 · 方向键选择，Enter 开玩";
  },
  onConnection(pads) {
    state.pads = pads;
    $("#connection-text").textContent = pads.length
      ? `${pads.length} 个手柄已连接`
      : "连接手柄";
    $("#connection").classList.toggle("connected", Boolean(pads.length));
    if (state.modal === "controllers") controllerContent();
  },
});
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) disposeInput();
});
function clock() {
  const now = new Date();
  $("#clock").textContent = now.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  $("#clock").dateTime = now.toISOString();
}
clock();
setInterval(clock, 30000);
loadCatalog();
