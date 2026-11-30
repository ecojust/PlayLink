// Bottom centre, above the quick bar: the hover pill ("松树 [左键] 砍伐") and, in build mode,
// the build strip with the chosen building, its cost and how to place it, or why the spot is blocked.
import { BUILDINGS } from '../../config/content.js';
import { buildCost } from '../../logic/buildings.js';
import { el, textEl, watch, watchClass, watchHidden, watchText } from '../dom.js';
import { artImg, iconUrl } from '../art.js';
import { createCost } from '../cost.js';
import { buildHints, isNeedNotice, parseHint } from '../format.js';
import { keyChip } from '../parts.js';

// Hint parts [keys, verb] as "[左键] 查看 · [右键]/[Esc] 取消".
function hintNodes(parts) {
  const out = [];
  parts.forEach(([keys, verb], k) => {
    if (k > 0) out.push(textEl('span', 'ew-hint__dot', '·'));
    keys.forEach((key, n) => {
      if (n > 0) out.push('/');
      out.push(keyChip(key));
    });
    out.push(verb);
  });
  return out;
}

function createHover(parent) {
  const root = el('div', 'ew-hover', parent);
  const label = el('span', 'ew-hover__label', root);
  const hint = el('span', 'ew-hint', root);
  const setHidden = watchHidden(root);
  const setNeed = watchClass(root, 'is-need');
  const show = watch((key) => {
    if (key === '') return;
    const [text, verb, color] = key.split('\n');
    label.textContent = text;
    if (color) label.style.setProperty('--rc', color);
    else label.style.removeProperty('--rc');
    hint.replaceChildren(...hintNodes(parseHint(verb)));
    setNeed(isNeedNotice(verb));
  });
  return (hover) => {
    setHidden(hover === null);
    show(hover === null ? '' : `${hover.label}\n${hover.hint}\n${hover.color ?? ''}`);
  };
}

function createBuildStrip(parent, tip) {
  const root = el('div', 'ew-buildbar', parent);
  const icon = el('span', 'ew-buildbar__icon', root);
  const name = el('span', 'ew-buildbar__name', root);
  const cost = createCost(root, tip);
  const hint = el('span', 'ew-hint', root);
  const reason = el('span', 'ew-buildbar__reason', root);
  const setReason = watchText(reason);
  const setHidden = watchHidden(root);
  const setBuilding = watch((id) => {
    icon.replaceChildren(artImg(iconUrl(id), 'ew-buildbar__img'));
    name.textContent = BUILDINGS[id].name;
    hint.replaceChildren(...hintNodes(buildHints(id)));
  });
  const setBad = watch((bad) => {
    root.classList.toggle('is-bad', bad);
    hint.hidden = bad;
    reason.hidden = !bad;
  });
  return (build, state) => {
    setHidden(!build.active);
    if (!build.active) return;
    setBuilding(build.buildingId);
    cost.update(buildCost(build.buildingId), state);
    setBad(!build.valid);
    if (!build.valid) setReason(build.reason);
  };
}

export function createHint(parent, tip) {
  const root = el('div', 'ew-hintbar', parent);
  const setHover = createHover(root);
  const setBuild = createBuildStrip(root, tip);
  return {
    update(state) {
      setBuild(state.build, state);
      setHover(state.build.active ? null : state.hover);
    },
  };
}
