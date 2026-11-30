// The DOM HUD over the game canvas (§5.5). The game pushes a state snapshot in every frame with
// update(state, dt) and calls the other methods on events; the UI answers through `actions`.
// It binds no game keys: hotkeys only appear as hints, and panels close through closePanel(). Only
// the hero chat's text fields handle keys, the ones typed into them (panels/chat.js).
//
//   const ui = createUI(rootEl, actions);
//   ui.update(state, dt)
//   ui.showScreen(name, data)   'title' { difficulty, hero } | 'pause' { difficulty, hero }
//                               | 'gameover' / 'victory' (run stats) | 'none'
//   ui.banner({ title, subtitle, lines, kind, portraits? })   kind 'night' | 'boss' | 'dawn'
//   ui.toast(text, kind, rarity?)                               kind 'info' | 'warn' | 'loot' | 'error'
//   ui.openPanel(name) / ui.closePanel() / ui.currentPanel()
//                               'build' | 'craft' | 'bag' | 'temple' | 'building' | 'chat'
//                               | 'merchant' | 'trial' | 'cultivate' | 'smithy' (or null)
//   ui.isPointerOverUI()
//
// It also owns the interface sounds, played through actions.sound(name): ui_click on every
// press, ui_open / ui_close with the panels, and the toast chimes (see hud/toasts.js).
import { el } from './dom.js';
import { mountFilters } from './filters.js';
import { createTooltip } from './tooltip.js';
import { createOverlays } from './hud/overlays.js';
import { createResources } from './hud/resources.js';
import { createObjectives } from './hud/objectives.js';
import { createClock } from './hud/clock.js';
import { createStats } from './hud/stats.js';
import { createMinimap } from './hud/minimap.js';
import { createWave } from './hud/wave.js';
import { createBanner } from './hud/banner.js';
import { createToasts } from './hud/toasts.js';
import { createHint } from './hud/hint.js';
import { createQuickbar } from './hud/quickbar.js';
import { createSidebar } from './panels/sidebar.js';
import { createBagPanel } from './panels/bag.js';
import { createTemplePanel } from './panels/temple.js';
import { createMerchantPanel } from './panels/merchant.js';
import { createSmithyPanel } from './panels/smithy.js';
import { createBuildingPanel } from './panels/building.js';
import { createChatPanel } from './panels/chat.js';
// ---- Rift trial ----
import { createTrial } from './hud/trial.js';
import { createTrialPanel } from './panels/trial.js';
import { createTitleScreen } from './screens/title.js';
import { createPauseScreen } from './screens/pause.js';
import { createEndScreen } from './screens/end.js';
// ---- Player progression ----
import { createProgress } from './hud/progress.js';
import { createSkillbar } from './hud/skillbar.js';
import { createCultivatePanel } from './panels/cultivate.js';

// Screens that replace the HUD; the pause screen dims it instead.
const FULL_SCREENS = new Set(['title', 'gameover', 'victory']);

export function createUI(rootEl, actions) {
  rootEl.classList.add('ew-ui');
  mountFilters(rootEl);
  // Later regions paint over earlier ones: the banner and toasts float above an open panel.
  const hud = el('div', 'ew-hud', rootEl);
  const overlays = createOverlays(hud);
  const region = (name) => el('div', `ew-region ew-region--${name}`, hud);
  const left = region('left');
  const right = region('right');
  const center = region('center');
  const top = region('top');
  const bottom = region('bottom');
  const tip = createTooltip(rootEl);

  // ---- Panels: at most one is open, and every close goes through closePanel().
  let current = null;
  let panels = null;

  function openPanel(name) {
    if (current) panels[current].close();
    tip.hide();
    current = name;
    panels[name].open();
    actions.sound('ui_open');
  }

  function closePanel() {
    if (!current) return;
    panels[current].close();
    tip.hide();
    current = null;
    actions.sound('ui_close');
  }

  const toggleBag = () => (current === 'bag' ? closePanel() : openPanel('bag'));
  const panelCtx = { tip, actions, open: openPanel, close: closePanel, current: () => current };

  const resources = createResources(left, tip);
  const goals = createObjectives(left);
  const sidebar = createSidebar(left, panelCtx);
  const clock = createClock(right, tip);
  const stats = createStats(right, tip);
  const building = createBuildingPanel(right, panelCtx);
  const minimap = createMinimap(right, tip);
  const wave = createWave(top);
  const trial = createTrial(top); // Rift trial
  const banner = createBanner(top);
  const toasts = createToasts(bottom, actions.sound);
  const hint = createHint(bottom, tip);
  // ---- Player progression ---- the level strip over the quick bar, the R V X slots beside it
  const dock = el('div', 'ew-dock', bottom);
  const progress = createProgress(dock, { tip, onOpen: () => (current === 'cultivate' ? closePanel() : openPanel('cultivate')) });
  const dockRow = el('div', 'ew-dock__row', dock);
  const quickbar = createQuickbar(dockRow, { tip, actions, toggleBag });
  const skillbar = createSkillbar(dockRow, { tip, onCast: actions.castSkill });
  panels = {
    ...sidebar.panels,
    bag: createBagPanel(center, panelCtx),
    temple: createTemplePanel(center, panelCtx),
    smithy: createSmithyPanel(center, panelCtx),
    merchant: createMerchantPanel(center, panelCtx), // ---- Merchant & gear ----
    building,
    chat: createChatPanel(left, panelCtx),
    trial: createTrialPanel(right, panelCtx), // Rift trial
    cultivate: createCultivatePanel(center, panelCtx), // ---- Player progression ----
  };

  // ---- Screens. A new run starts from the title or a restart, never from showScreen itself:
  // the victory screen gives way to endless nights of the same run.
  function newRun() {
    closePanel();
    toasts.clear();
    banner.clear();
    for (const widget of [resources, stats, quickbar, overlays]) widget.reset();
  }
  const start = (difficulty, hero) => {
    newRun();
    actions.startGame(difficulty, hero);
  };
  const restart = () => {
    newRun();
    actions.restart();
  };
  const toTitle = (difficulty, hero) => showScreen('title', { difficulty, hero });

  const endCtx = { tip, actions, restart, toTitle };
  const screens = {
    title: createTitleScreen(rootEl, { start }),
    pause: createPauseScreen(rootEl, { actions, restart }),
    gameover: createEndScreen(rootEl, 'gameover', endCtx),
    victory: createEndScreen(rootEl, 'victory', endCtx),
  };
  for (const screen of Object.values(screens)) screen.root.hidden = true;

  function showScreen(name, data) {
    for (const [key, screen] of Object.entries(screens)) screen.root.hidden = key !== name;
    if (name !== 'none') screens[name].show(data);
    rootEl.dataset.screen = name;
    hud.hidden = FULL_SCREENS.has(name);
    tip.hide();
    document.activeElement.blur();
  }

  // ---- Pointer: the game asks each frame whether the cursor is over an interactive element.
  let px = -1;
  let py = -1;
  const track = (e) => {
    px = e.clientX;
    py = e.clientY;
  };
  addEventListener('pointermove', track);
  addEventListener('pointerdown', track);
  // Every press clicks: a left click on any button, and a right click on an item slot whose
  // right-click action (unequip, salvage) has an item to act on. Slider drags stay silent.
  rootEl.addEventListener('click', (e) => {
    if (e.target.closest('button')) actions.sound('ui_click');
  });
  rootEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (e.target.closest('.has-item[data-right-click]')) actions.sound('ui_click');
  });
  // Buttons never take focus, so Space and Enter keep going to the game, or to the chat's text field.
  rootEl.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) e.preventDefault();
  });

  return {
    update(state, dt) {
      overlays.update(state, dt);
      resources.update(state);
      goals.update(state);
      sidebar.update(state);
      clock.update(state);
      stats.update(state);
      minimap.update(state, dt);
      wave.update(state);
      trial.update(state); // Rift trial
      banner.update(dt);
      toasts.update(dt);
      hint.update(state);
      quickbar.update(state);
      progress.update(state); // ---- Player progression ----
      skillbar.update(state);
      if (current) panels[current].update(state, dt);
    },
    showScreen,
    banner: (opts) => banner.show(opts),
    toast: (text, kind, rarity) => toasts.push(text, kind, rarity),
    openPanel,
    closePanel,
    currentPanel: () => current,
    isPointerOverUI() {
      const hit = document.elementFromPoint(px, py);
      return hit !== null && rootEl.contains(hit);
    },
  };
}
