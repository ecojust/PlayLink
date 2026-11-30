// Structure models (§5.3): kind -> factory(opts).
import { createBrazier } from './brazier.js';
import { createChest } from './chest.js';
import { createHeartfire } from './heartfire.js';
import { createSmithy } from './smithy.js';
import { createSpikes } from './spikes.js';
import { createArrowTower } from './tower-arrow.js';
import { createCatapultTower } from './tower-catapult.js';
import { createTemple } from './temple.js';
import { createStoneWall, createWoodWall } from './walls.js';

export const FACTORIES = {
  'building:wall_wood': createWoodWall,
  'building:wall_stone': createStoneWall,
  'building:spikes': createSpikes,
  'building:tower_arrow': createArrowTower,
  'building:tower_catapult': createCatapultTower,
  'building:brazier': createBrazier,
  'building:heartfire': createHeartfire,
  'building:temple': createTemple,
  'building:smithy': createSmithy,
  'building:chest': createChest,
};
