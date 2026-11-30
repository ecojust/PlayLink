// Character kinds for createModel (docs/emberwake-design.md §5.3): kind → (opts) => model handle.
import { MONSTERS } from '../../config/content.js';
import { Player } from './player.js';
import { Paladin } from './heroes/paladin.js';
import { Ranger } from './heroes/ranger.js';
import { Pyromancer } from './heroes/pyromancer.js';
import { Warden } from './heroes/warden.js';
import { Merchant } from './merchant.js';
import { Crawler } from './monsters/crawler.js';
import { Shaman } from './monsters/shaman.js';
import { Behemoth } from './monsters/behemoth.js';
import { Brute } from './monsters/brute.js';
import { Archer } from './monsters/archer.js';
import { Bat } from './monsters/bat.js';
import { Spider } from './monsters/spider.js';
import { Sovereign } from './monsters/sovereign.js';

export const FACTORIES = {
  'player:emberguard': (opts) => new Player(opts, 'emberguard'),
  'player:nightstalker': (opts) => new Player(opts, 'nightstalker'),
  'player:flamecaller': (opts) => new Player(opts, 'flamecaller'),
  'hero:paladin': (opts) => new Paladin(opts),
  'hero:ranger': (opts) => new Ranger(opts),
  'hero:pyromancer': (opts) => new Pyromancer(opts),
  'hero:warden': (opts) => new Warden(opts),
  // ---- Merchant & gear ----
  'merchant:merchant': (opts) => new Merchant(opts, 'merchant'),
  'merchant:black_market': (opts) => new Merchant(opts, 'black_market'),
  'monster:crawler': (opts) => new Crawler(opts, 'crawler'),
  'monster:crawler_mini': (opts) => new Crawler(opts, 'crawler_mini'),
  'monster:shaman': (opts) => new Shaman(opts),
  'monster:behemoth': (opts) => new Behemoth(opts),
  'monster:brute': (opts) => new Brute(opts),
  'monster:archer': (opts) => new Archer(opts),
  'monster:bat': (opts) => new Bat(opts),
  'monster:spider': (opts) => new Spider(opts),
  'monster:sovereign': (opts) => new Sovereign(opts),
};

// The endless bosses and mini-bosses wear another monster's model (MONSTERS[type].model): the sim's
// scale for them already includes their def.scale.
for (const [type, def] of Object.entries(MONSTERS)) {
  if (def.model !== undefined) FACTORIES[`monster:${type}`] = FACTORIES[`monster:${def.model}`];
}
