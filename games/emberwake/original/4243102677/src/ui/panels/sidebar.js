// The left rail with the crafting (C) and building (B) menus. Each group has three category
// tabs; a tab opens its group's flyout on that category, and clicking the open category again
// closes it. The flyout lists what the category makes: icon, name, hotkey, description, stats
// and the cost as have/need chips. It is rebuilt only when it opens or the category changes;
// per frame only statuses and chip numbers update.
import {
  BUILDINGS, BUILDING_CATEGORIES, RECIPES, RECIPE_CATEGORIES, TOOLS,
} from '../../config/content.js';
import { buildCost } from '../../logic/buildings.js';
import { KEYS } from '../../game/keys.js';
import { el, textEl, button, watchClass, watchText } from '../dom.js';
import { artImg, iconUrl } from '../art.js';
import { CATEGORY_GLYPHS, glyph } from '../glyphs.js';
import { createCost } from '../cost.js';
import { buildingStats, buildingStatus, recipeInfo, recipeStatus } from '../format.js';
import { createFrame } from './frame.js';
import { t } from '../../i18n/index.js';

const BUILDING_IDS = Object.keys(BUILDINGS);

const GROUPS = {
  craft: {
    title: t('制作'), hotkey: KEYS.craft[0], glyphName: 'hammer', verb: t('制作'),
    categories: RECIPE_CATEGORIES,
    entries: (category) => RECIPES.filter((r) => r.category === category),
    status: recipeStatus,
  },
  build: {
    title: t('建造'), hotkey: KEYS.build[0], glyphName: 'palisade', verb: t('建造'),
    categories: BUILDING_CATEGORIES,
    entries: (category) => BUILDING_IDS.filter((id) => BUILDINGS[id].category === category),
    status: buildingStatus,
  },
};

const STATUS_LABEL = { owned: t('已拥有'), built: t('已建造'), short: t('材料不足') };

function recipeRow(recipe) {
  const info = recipeInfo(recipe);
  return {
    iconId: info.iconId,
    name: info.name,
    hotkey: '',
    desc: info.desc,
    stat: info.stat,
    cost: recipe.cost,
    lockedLabel: recipe.requires ? t('需要{tool}', { tool: TOOLS[recipe.requires.tool].name }) : '',
  };
}

function buildingRow(id) {
  const def = BUILDINGS[id];
  return {
    iconId: id,
    name: def.name,
    hotkey: def.hotkey,
    desc: def.desc,
    stat: buildingStats(id),
    cost: buildCost(id),
    lockedLabel: '',
  };
}

function createRow(parent, row, { tip, verb, onPick }) {
  const root = button('ew-row', artImg(iconUrl(row.iconId), 'ew-row__icon'), onPick, parent);
  const main = el('span', 'ew-row__main', root);
  const head = el('span', 'ew-row__head', main);
  textEl('span', 'ew-row__name', row.name, head);
  if (row.hotkey) textEl('kbd', 'ew-key ew-row__key', row.hotkey, head);
  textEl('span', 'ew-row__desc', row.desc, main);
  if (row.stat) textEl('span', 'ew-row__stat', row.stat, main);
  const cost = createCost(main, tip);
  const setLabel = watchText(el('span', 'ew-row__act', root));
  let status = null;
  return (entryStatus, state) => {
    cost.update(row.cost, state);
    if (entryStatus === status) return;
    if (status) root.classList.remove(`is-${status}`);
    status = entryStatus;
    root.classList.add(`is-${status}`);
    setLabel(status === 'ready' ? verb : status === 'locked' ? row.lockedLabel : STATUS_LABEL[status]);
  };
}

function createGroup(rail, flyouts, name, { tip, actions, open, close, current }) {
  const group = GROUPS[name];
  const categoryIds = Object.keys(group.categories);
  const entries = Object.fromEntries(categoryIds.map((id) => [id, group.entries(id)]));
  let category = categoryIds[0];
  let rows = [];

  const box = el('div', `ew-rail__group ew-rail__group--${name}`, rail);
  const head = button('ew-rail__head', textEl('span', 'ew-rail__title', group.title),
    () => (current() === name ? close() : open(name)), box);
  textEl('kbd', 'ew-key ew-rail__key', group.hotkey, head);
  const setHeadOn = watchClass(head, 'is-on');

  const tabs = categoryIds.map((id) => {
    const tab = button('ew-rail__tab', glyph(CATEGORY_GLYPHS[id], 'ew-rail__glyph'), () => {
      if (current() === name && category === id) return close();
      category = id;
      if (current() === name) frame.open();
      else open(name);
    }, box);
    textEl('span', 'ew-rail__label', group.categories[id].name, tab);
    el('span', 'ew-rail__dot', tab);
    return { id, setOn: watchClass(tab, 'is-on'), setReady: watchClass(tab, 'has-ready') };
  });

  const frame = createFrame(flyouts, {
    name, title: group.title, glyphName: group.glyphName, hotkey: group.hotkey, onClose: close,
  });
  frame.root.classList.add('ew-flyout');
  const list = el('div', 'ew-rows', frame.body);

  const pick = name === 'craft'
    ? (recipe) => () => actions.craft(recipe.id)
    : (id) => () => actions.selectBuilding(id);
  const describe = name === 'craft' ? recipeRow : buildingRow;

  function rebuild() {
    frame.setTitle(`${group.title} · ${group.categories[category].name}`);
    list.replaceChildren();
    rows = entries[category].map((entry) => ({
      entry,
      update: createRow(list, describe(entry), { tip, verb: group.verb, onPick: pick(entry) }),
    }));
  }

  return {
    panel: {
      open: () => frame.open(),
      close: () => frame.close(),
      update(state) {
        if (frame.takeFresh()) rebuild();
        for (const row of rows) row.update(group.status(row.entry, state), state);
      },
    },
    // Rail state: which tab is lit, and which categories have something ready to make.
    updateRail(state) {
      const isOpen = current() === name;
      setHeadOn(isOpen);
      for (const tab of tabs) {
        tab.setOn(isOpen && tab.id === category);
        tab.setReady(entries[tab.id].some((entry) => group.status(entry, state) === 'ready'));
      }
    },
  };
}

// ctx: { tip, actions, open(name), close(), current() } from the panel manager.
export function createSidebar(parent, ctx) {
  const root = el('nav', 'ew-sidebar', parent);
  const rail = el('div', 'ew-rail', root);
  const flyouts = el('div', 'ew-flyouts', root);
  const craft = createGroup(rail, flyouts, 'craft', ctx);
  const build = createGroup(rail, flyouts, 'build', ctx);
  return {
    panels: { craft: craft.panel, build: build.panel },
    update(state) {
      craft.updateRail(state);
      build.updateRail(state);
    },
  };
}
