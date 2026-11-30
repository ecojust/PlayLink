// The wandering merchant 行商: from day MERCHANT.firstDay he walks in from the edge of the map each dawn,
// trades by the fire through the day and walks off at dusk. Every MERCHANT.blackMarketEvery-th day the
// black-market trader 黑市行商 comes instead, with a legendary and set pieces. Every roll he makes (his
// way in, his stock, a restock) draws from sim.rng.shop, the last fork, so a day of shopping leaves the
// night's draws as they were. He is no target for monsters and takes no damage.
//
// Shards pay for gear, goods, restocks, the forge (forge.js) and respecs; gold pays for consumables.
import { MERCHANT, HIGH_TIER, LOOT } from '../config/balance.js';
import { CONSUMABLES, MERCHANT_NAMES, SHOP_GOODS } from '../config/content.js';
import { dampAngle } from '../core/math.js';
import { rollGear, nightHighTierChance } from './loot.js';
import { rollSetPiece } from './sets.js';
import { openSpot, planTo } from './hero-path.js';
import { TILE } from './grid.js';
import { addSkillPoints, attributesSpent, factionChosen, respecFaction, respecAttributes, restat } from './progression.js';
import { t } from '../i18n/index.js';

const RADIUS = 0.5;
const ARRIVE = 0.4; // meters from a waypoint that count as reaching it
const TURN_RATE = 8;
const RESPECS = { faction: respecFaction, attributes: respecAttributes };

// sim.shop: the day he last came, his stock-uid counter, the goods bought (their prices climb) and the
// respecs done.
export function createShop() {
  return { lastDay: 0, uidSeq: 0, bought: Object.fromEntries(Object.keys(SHOP_GOODS).map((id) => [id, 0])), respecs: 0 };
}

const isBlackMarketDay = (day) => day % MERCHANT.blackMarketEvery === 0;

// ---- prices (in shards, consumables in gold) ----

export const gearPrice = (sim, item) =>
  Math.round(MERCHANT.gearPrice[item.rarity] * (1 + MERCHANT.gearPricePerNight * sim.world.clock.night));
export const goodPrice = (sim, id) => MERCHANT.goods[id].price + MERCHANT.goods[id].step * sim.shop.bought[id];
export const respecPrice = (sim) => MERCHANT.respec.price + MERCHANT.respec.step * sim.shop.respecs;

// The merchant panel's view of him (uiState().merchant), null while he is away: stock with prices (null
// where sold), the goods and consumables with prices, the restock price, and the respec price with
// whether there is a faction and spent attribute points to respec.
export function merchantState(sim) {
  const m = sim.world.merchant;
  if (m === null) return null;
  return {
    id: m.id, type: m.type, name: m.name, trading: trader(sim) !== null,
    stock: m.stock.map((item) => item && { item, price: gearPrice(sim, item) }),
    goods: Object.keys(SHOP_GOODS).map((id) => ({ id, price: goodPrice(sim, id) })),
    consumables: Object.entries(MERCHANT.consumables).map(([id, price]) => ({ id, price })),
    restock: MERCHANT.restock,
    respec: { price: respecPrice(sim), faction: factionChosen(sim), attributes: attributesSpent(sim) > 0 },
  };
}

// ---- the day ----

export function updateMerchant(sim, h) {
  const { clock } = sim.world;
  const daytime = clock.phase === 'dawn' || clock.phase === 'day';
  const m = sim.world.merchant;
  if (m === null) {
    if (daytime && clock.day >= MERCHANT.firstDay && sim.shop.lastDay !== clock.day) arrive(sim);
    return;
  }
  if (clock.phase === 'night') {
    sim.world.merchant = null;
    return;
  }
  if (!daytime && m.state !== 'leaving') {
    m.state = 'leaving';
    planTo(sim.grid, m, m.exitX, m.exitZ, 0);
  }
  if (m.state === 'arriving') {
    m.walkFor += h;
    if (walk(sim, m, m.standX, m.standZ, h) || m.walkFor >= MERCHANT.settleAfter) {
      m.x = m.standX;
      m.z = m.standZ;
      m.moving = 0;
      m.state = 'open';
    }
  } else if (m.state === 'open') {
    const p = sim.world.player;
    m.yaw = dampAngle(m.yaw, Math.atan2(p.x - m.x, p.z - m.z), TURN_RATE, h);
  } else if (walk(sim, m, m.exitX, m.exitZ, h)) {
    sim.world.merchant = null;
  }
}

function arrive(sim) {
  const rng = sim.rng.shop;
  const { day } = sim.world.clock;
  sim.shop.lastDay = day;
  const type = isBlackMarketDay(day) ? 'black_market' : 'merchant';
  const a = rng.range(0, Math.PI * 2);
  const dx = Math.sin(a), dz = Math.cos(a);
  const stand = { x: dx * MERCHANT.standAt, z: dz * MERCHANT.standAt };
  // The merchant steps out of the wilds MERCHANT.enterFrom out, or nearer where water or rock stands there.
  let from = MERCHANT.enterFrom;
  while (!sim.grid.standable(dx * from, dz * from)) from -= TILE / 2;
  openSpot(sim.grid, stand.x, stand.z, stand); // stays put when no cell nearby is open; collision sorts it out
  const m = {
    id: 'merchant', kind: 'merchant', type, name: MERCHANT_NAMES[type],
    x: dx * from, z: dz * from, yaw: a + Math.PI, radius: RADIUS, moving: 0, state: 'arriving',
    stock: rollStock(sim, type),
    // sim-private
    standX: stand.x, standZ: stand.z, exitX: dx * from, exitZ: dz * from, walkFor: 0,
    path: [], pathAt: 0, pathGoal: -1, replanIn: 0,
  };
  planTo(sim.grid, m, m.standX, m.standZ, 0);
  sim.world.merchant = m;
  sim.emit({ type: 'merchantArrived', merchant: type });
}

// One step toward (tx, tz) along the planned route (straight on when there is none). True on arrival.
function walk(sim, m, tx, tz, h) {
  const { path } = m;
  while (m.pathAt >= 0 && m.pathAt < path.length && Math.hypot(path[m.pathAt] - m.x, path[m.pathAt + 1] - m.z) <= ARRIVE) m.pathAt += 2;
  const next = m.pathAt >= 0 && m.pathAt < path.length;
  const gx = next ? path[m.pathAt] : tx, gz = next ? path[m.pathAt + 1] : tz;
  const dx = gx - m.x, dz = gz - m.z;
  const d = Math.hypot(dx, dz);
  if (!next && d <= ARRIVE) return true;
  const full = MERCHANT.speed * sim.grid.speedAt(m.x, m.z) * h;
  const step = Math.min(d, full);
  const x0 = m.x, z0 = m.z;
  m.x += (dx / d) * step;
  m.z += (dz / d) * step;
  sim.grid.collide(m, m.radius);
  m.moving = Math.min(1, Math.hypot(m.x - x0, m.z - z0) / full);
  m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), TURN_RATE, h);
  return false;
}

// MERCHANT.stock pieces at tonight's item level, rarity weighted by the night. The black market's
// start with its legendaries and set pieces, and the rest are at least rare with a high chance of a
// high-tier base; the ordinary merchant's take high-tier bases as the night's drops do.
function rollStock(sim, type) {
  const rng = sim.rng.shop;
  const { night } = sim.world.clock;
  const ilvl = Math.max(1, night) * LOOT.itemLevelPerNight;
  const uid = () => `k${++sim.shop.uidSeq}`;
  const black = type === 'black_market';
  const { blackMarket } = MERCHANT;
  const stock = [];
  if (black) {
    for (let k = 0; k < blackMarket.legendaries; k++) stock.push(rollGear(rng, { uid: uid(), ilvl, legendary: true }));
    for (let k = 0; k < blackMarket.setPieces; k++) stock.push(rollSetPiece(rng, { uid: uid(), ilvl }));
  }
  const minRarity = black ? blackMarket.minRarity : 0;
  const highTierChance = black ? HIGH_TIER.blackMarketChance : nightHighTierChance(night);
  while (stock.length < MERCHANT.stock) stock.push(rollGear(rng, { uid: uid(), ilvl, minRarity, fromMonster: false, highTierChance }));
  return stock;
}

// ---- commands (shared with forge.js) ----

// The merchant while he trades (not on his way out), or null.
export function trader(sim) {
  const m = sim.world.merchant;
  return m !== null && m.state !== 'leaving' ? m : null;
}

export const NOT_HERE = () => ({ ok: false, reason: t('行商不在营地') });
export const shardsShort = (sim, price) => (sim.inv.count('shard') < price ? { ok: false, reason: t('夜晶不足') } : null);

export function buyGear(sim, uid) {
  const m = trader(sim);
  if (m === null) return NOT_HERE();
  const k = m.stock.findIndex((item) => item !== null && item.uid === uid);
  if (k === -1) throw new Error(`merchant: no ${uid} in stock`);
  const item = m.stock[k];
  if (sim.inv.freeSlot() === -1) return { ok: false, reason: t('背包已满') };
  const price = gearPrice(sim, item);
  const short = shardsShort(sim, price);
  if (short) return short;
  sim.inv.add('shard', -price);
  m.stock[k] = null;
  sim.inv.addItem(item);
  return { ok: true };
}

export function buyGood(sim, id) {
  if (!SHOP_GOODS[id]) throw new Error(`merchant: unknown good ${id}`);
  if (trader(sim) === null) return NOT_HERE();
  const price = goodPrice(sim, id);
  const short = shardsShort(sim, price);
  if (short) return short;
  sim.inv.add('shard', -price);
  sim.shop.bought[id]++;
  const good = MERCHANT.goods[id];
  if (id === 'skill_tome') {
    addSkillPoints(sim, good.skillPoints);
  } else if (id === 'life_seed') {
    sim.progress.perks.maxHp += good.maxHp;
    restat(sim);
  } else {
    sim.world.fire.maxFuel += good.maxFuel;
  }
  return { ok: true };
}

export function buyConsumable(sim, id) {
  const price = MERCHANT.consumables[id];
  if (price === undefined || !CONSUMABLES[id]) throw new Error(`merchant: ${id} is not for sale`);
  if (trader(sim) === null) return NOT_HERE();
  if (sim.inv.count('gold') < price) return { ok: false, reason: t('金块不足') };
  sim.inv.add('gold', -price);
  sim.inv.add(id, 1);
  return { ok: true };
}

// A fresh stock of gear in place of what is left.
export function restock(sim) {
  const m = trader(sim);
  if (m === null) return NOT_HERE();
  const short = shardsShort(sim, MERCHANT.restock);
  if (short) return short;
  sim.inv.add('shard', -MERCHANT.restock);
  m.stock = rollStock(sim, m.type);
  return { ok: true };
}

// which: 'faction' | 'attributes'. The hook decides whether it can be done; the price is paid only then.
export function respec(sim, which) {
  const hook = RESPECS[which];
  if (!hook) throw new Error(`merchant: unknown respec ${which}`);
  if (trader(sim) === null) return NOT_HERE();
  const price = respecPrice(sim);
  const short = shardsShort(sim, price);
  if (short) return short;
  const done = hook(sim);
  if (!done.ok) return done;
  sim.inv.add('shard', -price);
  sim.shop.respecs++;
  return { ok: true };
}
