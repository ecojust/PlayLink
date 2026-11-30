// The day-one objective tracker (§5.5 `objectives`). Counters live in sim.tutorial and are bumped by
// gathering.js (trees), fire.js (fed), buildings.js (walls, tower); the list is empty after day one.
import { t } from '../i18n/index.js';

const TREES = 3;
const WALLS = 4;

export const createTutorial = () => ({ trees: 0, fed: false, walls: 0, tower: false });

export function objectives(sim) {
  if (sim.world.clock.day !== 1) return [];
  const done = sim.tutorial;
  return [
    { text: t('砍倒 {n} 棵树（{have}/{n}）', { n: TREES, have: Math.min(done.trees, TREES) }), done: done.trees >= TREES },
    { text: t('为薪火添柴'), done: done.fed },
    { text: t('制作鹤嘴镐'), done: sim.inv.tools.pickaxe },
    { text: t('建造 {n} 段木栅栏（{have}/{n}）', { n: WALLS, have: Math.min(done.walls, WALLS) }), done: done.walls >= WALLS },
    { text: t('建造一座箭塔'), done: done.tower },
  ];
}
