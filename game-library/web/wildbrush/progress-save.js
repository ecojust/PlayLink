/* Permanent exploration checkpoints. Transient combat, paint and unfinished puzzles
 * intentionally restart at the outdoor camp; no renderer/physics graph is serialized. */
(() => {
  'use strict';
  const KEY = 'puretv:save:["wildbrush","exploration"]';
  const ITEMS = ['heartContainer', 'chromaBrush', 'brushflight', 'staminaVessel', 'skyMantle', 'lantern', 'emberCrest', 'frostCrest', 'cloudstep'];
  const COLORS = ['blue', 'green', 'red', 'yellow'];
  const managers = [];
  let loading = false, blocked = false, pending = null, context, autosave;
  const permanent = chest => ITEMS.includes(chest.def?.loot?.item);
  const layout = manager => manager.chests.filter(permanent).map(chest => chest.def.id);
  function list(value, allowed) {
    return Array.isArray(value) && value.length <= allowed.length && new Set(value).size === value.length && value.every(item => allowed.includes(item));
  }
  function validate(value) {
    if (!value || value.version !== 1 || !value.player || !value.content || !value.boss) return false;
    const p = value.player, c = value.content, b = value.boss;
    if (!list(p.items, ITEMS) || !Number.isInteger(p.healthMax) || p.healthMax < 5 || p.healthMax > 10 ||
        !Number.isFinite(p.staminaMax) || p.staminaMax < 1 || p.staminaMax > 3 ||
        !list(c.shrines, COLORS) || typeof c.perchClaimed !== 'boolean' ||
        typeof value.caverns !== 'boolean' || !Array.isArray(value.temples) || value.temples.length !== 2 || value.temples.some(done => typeof done !== 'boolean') ||
        typeof b.defeated !== 'boolean' || typeof b.rewardClaimed !== 'boolean' || b.rewardClaimed && !b.defeated ||
        !Array.isArray(value.chests) || value.chests.length !== managers.length) return false;
    // Reject impossible reward combinations before mutating any native module.
    if (c.perchClaimed && (c.shrines.length !== 4 || !p.items.includes('brushflight')) ||
        value.caverns && !p.items.includes('lantern') ||
        value.temples[0] && !p.items.includes('emberCrest') || value.temples[1] && !p.items.includes('frostCrest') ||
        b.rewardClaimed && !p.items.includes('chromaBrush')) return false;
    return value.chests.every((entry, index) => {
      const ids = layout(managers[index]);
      return entry && Array.isArray(entry.ids) && JSON.stringify(entry.ids) === JSON.stringify(ids) && list(entry.opened, ids) &&
        entry.opened.every(id => p.items.includes(managers[index].chests.find(chest => chest.def.id === id).def.loot.item));
    });
  }
  function capture(ctx) {
    const value = {version: 1, player: ctx.player.saveProgress(), content: ctx.content.saveProgress(),
      caverns: ctx.caverns.completed, temples: ctx.temples.saveProgress(), boss: ctx.boss.saveProgress(),
      chests: managers.map(manager => ({ids: layout(manager), opened: manager.chests.filter(chest => permanent(chest) && chest.opened).map(chest => chest.def.id)}))};
    if (!validate(value)) throw new Error('探索进度尚未形成完整检查点');
    return value;
  }
  function restore(ctx, value) {
    if (!validate(value)) throw new Error('探索检查点无效或版本不兼容');
    // Restore only after all modules exist. Native completion/openInstant methods
    // set the world flags without awarding items again. Inventory is applied last.
    ctx.content.restoreProgress(value.content);
    ctx.caverns.restoreProgress(value.caverns);
    ctx.temples.restoreProgress(value.temples);
    ctx.boss.restoreProgress(value.boss);
    value.chests.forEach((entry, index) => entry.opened.forEach(id => managers[index].openInstant(id)));
    ctx.player.restoreProgress(value.player);
    return true;
  }
  function title(message) {
    const start = document.querySelector('.tt-begin span');
    const foot = document.querySelector('.tt-foot');
    if (start) start.textContent = message || (pending ? 'A / Enter 继续探索 · 从营地出发' : 'A / Enter 开始探索');
    if (foot && (pending || blocked)) foot.textContent = '保留神龛、能力、永久宝箱与已完成区域；战斗和未完成谜题重新开始。X 重新开始';
    else if (foot) foot.textContent = '探索进度每 30 秒自动保存；继续时返回营地。';
  }
  function newGame() {
    if (!context || context.ui.started || loading || (!pending && !blocked)) return false;
    try { window.localStorage.removeItem(KEY); }
    catch { title('无法清除存档 · 请稍后重试'); return false; }
    pending = null; blocked = false; title();
    return true;
  }
  function attach(ctx) {
    if (context || !window.PlayLinkGamepad?.createAutosave) return;
    // Screenshot/cheat/warp modes must never overwrite an ordinary adventure.
    if (ctx.debug || ctx.shotMode || ['nosave','capture','harness','at','warp','trials','perch','boss','cave','temple','fly','giveitem','items','hp','stamina','outfit','brush','dummy','climbanywhere','debugpaint'].some(key => ctx.params.has(key))) return;
    if (![ctx.player,ctx.content,ctx.temples,ctx.boss].every(module => typeof module?.saveProgress === 'function' && typeof module.restoreProgress === 'function') || typeof ctx.caverns?.restoreProgress !== 'function' || !managers.length) return;
    context = ctx;
    try {
      const stored = window.localStorage.getItem(KEY);
      if (stored !== null) {
        pending = JSON.parse(stored);
        if (!validate(pending)) throw new Error('invalid checkpoint');
      }
    } catch { pending = null; blocked = true; }
    autosave = window.PlayLinkGamepad.createAutosave({gameId: 'wildbrush', slot: 'exploration',
      ready: () => ctx.ui.started && !loading && !blocked && ctx.player.progressSaveSafe && !ctx.boss.active && managers.every(manager => manager.mode === 'idle'),
      capture: () => capture(ctx), restore: value => restore(ctx, value)});
    ctx.events.once('game:ready', () => {
      title(blocked ? '存档无法读取 · X 重新开始' : undefined);
      // Native title A/START/Enter still owns Continue; X is a separate, explicit
      // reset choice. Both host and standalone physical pads use the same SDK.
      const foot = document.querySelector('.tt-foot');
      foot?.addEventListener('click', event => { if (pending || blocked) { event.stopPropagation(); newGame(); } });
    });
    ctx.events.once('game:start', () => {
      if (!pending) return;
      loading = true;
      ctx.player.setInputHold('exploration-restore', true);
      void autosave.load().then(result => {
        if (result !== true) { blocked = true; ctx.ui.toast('探索存档读取失败', '未覆盖原存档；请重新打开游戏后重试。'); }
        else pending = null;
      }).finally(() => { loading = false; ctx.player.setInputHold('exploration-restore', false); });
    });
    window.addEventListener('keydown', event => { if (event.code === 'KeyX' && !ctx.ui.started) { event.preventDefault(); newGame(); } });
    window.PlayLinkGamepad.connect({onInput: event => { if (event.key === 'X' && event.pressed && !ctx.ui.started) newGame(); }});
  }
  window.PlayLinkWildbrushSave = {KEY, validate, capture, restore, attach, newGame,
    registerChests(manager) { managers.push(manager); }, get loading() { return loading || blocked; }};
})();
